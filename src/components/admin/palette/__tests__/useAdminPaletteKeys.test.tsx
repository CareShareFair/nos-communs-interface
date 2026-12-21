import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { type Command, CommandRegistry } from '@/services/commands'
import { LETTER_WINDOW_MS } from '@/services/commands/letterWindow'
import { KeyboardShortcutsStore } from '@/services/KeyboardShortcutsStore'

import { usePaletteStore } from '../paletteStore'
import { useAdminPaletteKeys } from '../useAdminPaletteKeys'

const mocks = vi.hoisted(() => ({ captureEvent: vi.fn() }))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: mocks.captureEvent }),
}))

const press = (
  key: string,
  init: KeyboardEventInit = {},
  target: EventTarget = document.body
) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    cancelable: true,
    ...init,
  })
  act(() => {
    target.dispatchEvent(event)
  })
  return event
}

describe('useAdminPaletteKeys', () => {
  let time: number
  let registry: CommandRegistry
  let shortcuts: KeyboardShortcutsStore
  const goUsers = vi.fn()
  const goMaterials = vi.fn()
  const runAfterClose = vi.fn((run: () => void) => {
    usePaletteStore.getState().closePalette()
    run()
  })

  const nav = (id: string, leaderKey: string, run: () => void): Command => ({
    id,
    title: id,
    group: 'navigation',
    scope: 'global',
    leaderKey,
    run,
  })

  const mountKeys = () =>
    renderHook(() =>
      useAdminPaletteKeys({
        runAfterClose,
        registry,
        shortcuts,
        now: () => time,
      })
    )

  const doubleShift = (target?: EventTarget) => {
    press('Shift', { shiftKey: true }, target)
    time += 100
    press('Shift', { shiftKey: true }, target)
  }

  beforeEach(() => {
    vi.useFakeTimers()
    time = 1_000
    registry = new CommandRegistry()
    registry.register([
      nav('users', 'u', goUsers),
      nav('materials', 'm', goMaterials),
    ])
    shortcuts = new KeyboardShortcutsStore({ now: () => time })
    act(() => usePaletteStore.setState({ open: false, helpOpen: false }))
  })

  afterEach(() => {
    shortcuts.destroy()
    document.body.replaceChildren()
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('opens the palette with Ctrl+K, even from a field, and closes it again', () => {
    const { unmount } = mountKeys()
    const input = document.body.appendChild(document.createElement('input'))

    const event = press('k', { ctrlKey: true }, input)
    expect(event.defaultPrevented).toBe(true)
    expect(usePaletteStore.getState()).toMatchObject({
      open: true,
      source: 'mod_k',
    })

    press('k', { metaKey: true })
    expect(usePaletteStore.getState().open).toBe(false)
    unmount()
  })

  it('opens the palette in letter mode on a double-Shift; u goes to the users', () => {
    const { result, unmount } = mountKeys()
    doubleShift()
    expect(usePaletteStore.getState()).toMatchObject({
      open: true,
      source: 'double_shift',
    })
    expect(result.current.letterActive).toBe(true)

    const event = press('u')
    expect(event.defaultPrevented).toBe(true)
    expect(goUsers).toHaveBeenCalledTimes(1)
    expect(usePaletteStore.getState().open).toBe(false)
    expect(mocks.captureEvent).toHaveBeenCalledWith('keyboard_shortcut_used', {
      shortcut: 'u',
      command: 'users',
      category: 'navigation',
    })
    unmount()
  })

  it('lets any other key end the window and reach the palette', () => {
    const { result, unmount } = mountKeys()
    doubleShift()

    const x = press('x')
    expect(x.defaultPrevented).toBe(false)
    expect(result.current.letterActive).toBe(false)

    // Out of the window, letters are text again.
    expect(press('u').defaultPrevented).toBe(false)
    expect(goUsers).not.toHaveBeenCalled()
    expect(usePaletteStore.getState().open).toBe(true)
    unmount()
  })

  it('keeps the window through a modifier, not through Shift + a letter', () => {
    const { unmount } = mountKeys()
    doubleShift()
    press('Control')
    press('M', { shiftKey: true })
    expect(goMaterials).not.toHaveBeenCalled()
    unmount()
  })

  it('closes the window after three seconds', () => {
    const { result, unmount } = mountKeys()
    doubleShift()
    time += LETTER_WINDOW_MS
    act(() => {
      vi.advanceTimersByTime(LETTER_WINDOW_MS)
    })
    expect(result.current.letterActive).toBe(false)

    press('u')
    expect(goUsers).not.toHaveBeenCalled()
    unmount()
  })

  it('opens nothing on a double-Shift typed in a field', () => {
    const { unmount } = mountKeys()
    const input = document.body.appendChild(document.createElement('input'))
    doubleShift(input)
    expect(usePaletteStore.getState().open).toBe(false)
    unmount()
  })

  it('runs command hotkeys, Escape first, and none while the palette is open', () => {
    const escape = vi.fn()
    const help = vi.fn()
    registry.register([
      {
        id: 'list.escape',
        title: 'escape',
        group: 'list',
        scope: 'list',
        hotkey: 'escape',
        run: escape,
      },
      {
        id: 'help',
        title: 'help',
        group: 'help',
        scope: 'global',
        hotkey: '?',
        run: help,
      },
    ])
    const { unmount } = mountKeys()

    // A layer that swallows Escape on the document (a popover) comes too late.
    const swallow = (event: KeyboardEvent) => event.preventDefault()
    document.addEventListener('keydown', swallow, true)
    press('Escape')
    document.removeEventListener('keydown', swallow, true)
    expect(escape).toHaveBeenCalledTimes(1)

    press('?', { shiftKey: true })
    expect(help).toHaveBeenCalledTimes(1)

    press('k', { ctrlKey: true })
    press('?', { shiftKey: true })
    expect(help).toHaveBeenCalledTimes(1)
    unmount()
  })
})
