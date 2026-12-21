import { useEffect, useRef, useState } from 'react'

import { useTracking } from '@/hooks/useTracking'
import {
  comboOf,
  type Command,
  CommandRegistry,
  commandRegistry,
  findHotkeyCommand,
  LETTER_WINDOW_MS,
  LetterWindow,
} from '@/services/commands'
import { isComposing } from '@/services/commands/keyboardGuards'
import {
  KeyboardShortcutsStore,
  keyboardShortcutsStore,
} from '@/services/KeyboardShortcutsStore'

import { usePaletteStore } from './paletteStore'

/** The command a navigation letter runs after a double-Shift. */
export const leaderCommandOf = (
  registry: CommandRegistry,
  letter: string
): Command | undefined =>
  registry.getActive().find((command) => command.leaderKey === letter)

const leaderLetters = (registry: CommandRegistry): ReadonlySet<string> =>
  new Set(
    registry
      .getActive()
      .flatMap((command) => (command.leaderKey ? [command.leaderKey] : []))
  )

/**
 * The keys of the admin palette, installed once by the layout:
 *
 * - Ctrl/Cmd+K opens it (or closes it), even from a field;
 * - a double-Shift outside a field opens it too and starts a 3-second window in which a bare
 *   navigation letter goes to its section. A permanent capture listener reads the window from
 *   a ref, so the letter is caught before it reaches the palette's input; any other key ends the
 *   window and goes on (typed in the input, Tab, ↓, Escape);
 * - the hotkeys of the registered commands (`?`, the list's j, k, x…).
 *
 * `runAfterClose` closes the palette, then runs: a navigation started while a Chakra dialog is
 * open is cancelled.
 */
export function useAdminPaletteKeys({
  runAfterClose,
  registry = commandRegistry,
  shortcuts = keyboardShortcutsStore,
  now,
}: {
  runAfterClose: (run: () => void) => void
  registry?: CommandRegistry
  shortcuts?: KeyboardShortcutsStore
  now?: () => number
}) {
  const { captureEvent } = useTracking()
  const [letterActive, setLetterActive] = useState(false)
  const windowRef = useRef<LetterWindow | null>(null)
  if (!windowRef.current) {
    windowRef.current = new LetterWindow({
      letters: () => leaderLetters(registry),
      now,
    })
  }
  const runRef = useRef(runAfterClose)
  const trackRef = useRef(captureEvent)
  useEffect(() => {
    runRef.current = runAfterClose
    trackRef.current = captureEvent
  })

  const open = usePaletteStore((state) => state.open)

  // Ctrl/Cmd+K: in the bubble phase, after the fields had their say.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (isComposing(event) || event.repeat) return
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey)
        return
      if (event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      const state = usePaletteStore.getState()
      if (state.open) state.closePalette()
      else state.openPalette('mod_k')
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  // Double-Shift: the palette, with the letter window open.
  useEffect(
    () =>
      shortcuts.onDoubleShift(() => {
        windowRef.current?.open()
        setLetterActive(true)
        usePaletteStore.getState().openPalette('double_shift')
      }),
    [shortcuts]
  )

  // The letter window, read in the capture phase before the input gets the key.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const decision = windowRef.current?.decide(event)
      if (!decision || decision.kind === 'inactive' || decision.kind === 'keep')
        return
      setLetterActive(false)
      if (decision.kind !== 'navigate') return
      const command = leaderCommandOf(registry, decision.letter)
      if (!command) return
      event.preventDefault()
      event.stopPropagation()
      trackRef.current('keyboard_shortcut_used', {
        shortcut: decision.letter,
        command: command.id,
        category: 'navigation',
      })
      runRef.current(command.run)
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [registry])

  // The window lasts 3 seconds, and never outlives the palette.
  useEffect(() => {
    if (!open) {
      windowRef.current?.close()
      setLetterActive(false)
      return
    }
    if (!letterActive) return
    const timer = setTimeout(() => {
      windowRef.current?.close()
      setLetterActive(false)
    }, LETTER_WINDOW_MS)
    return () => clearTimeout(timer)
  }, [open, letterActive])

  // The hotkeys of the registered commands. Escape is read in the capture phase: an open
  // popover layer (the selection bar is one) swallows it on the document before the bubble
  // phase, yet a dialog, a menu or a field holding focus still keeps it (`findHotkeyCommand`).
  useEffect(() => {
    const dispatch = (event: KeyboardEvent, phase: 'capture' | 'bubble') => {
      if ((event.key === 'Escape') !== (phase === 'capture')) return
      if (usePaletteStore.getState().open) return
      const command = findHotkeyCommand(event, registry.getSnapshot())
      if (!command) return
      event.preventDefault()
      trackRef.current('keyboard_shortcut_used', {
        shortcut: comboOf(event),
        command: command.id,
        category: command.scope,
      })
      command.run()
    }
    const onCapture = (event: KeyboardEvent) => dispatch(event, 'capture')
    const onBubble = (event: KeyboardEvent) => dispatch(event, 'bubble')
    window.addEventListener('keydown', onCapture, true)
    document.addEventListener('keydown', onBubble)
    return () => {
      window.removeEventListener('keydown', onCapture, true)
      document.removeEventListener('keydown', onBubble)
    }
  }, [registry])

  return { letterActive }
}
