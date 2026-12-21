import { isActive } from './commandRegistry'
import {
  hasCommandModifier,
  isComposing,
  isEditableTarget,
  isInsideOverlay,
  isInteractiveTarget,
} from './keyboardGuards'
import { type Command, type Hotkey, hotkeysOf } from './types'

const MODIFIER_ORDER = ['ctrl', 'alt', 'meta', 'shift'] as const

/** Keys whose auto-repeat keeps moving (holding j walks down the rows). */
const REPEATABLE = new Set(['j', 'k', 'arrowdown', 'arrowup'])

export const isMacPlatform = (): boolean =>
  typeof navigator !== 'undefined' &&
  /mac|iphone|ipad|ipod/i.test(
    (navigator as Navigator & { userAgentData?: { platform?: string } })
      .userAgentData?.platform ??
      navigator.platform ??
      ''
  )

/** `Mod+Shift+F` → `ctrl+shift+f` (or `meta+…` on macOS), modifiers in a fixed order. */
export function normaliseHotkey(hotkey: Hotkey, isMac = isMacPlatform()) {
  const parts = hotkey.toLowerCase().split('+')
  const key = parts.pop() ?? ''
  const modifiers = new Set(
    parts.map((part) => (part === 'mod' ? (isMac ? 'meta' : 'ctrl') : part))
  )
  return [...MODIFIER_ORDER.filter((m) => modifiers.has(m)), key].join('+')
}

type KeyLike = Pick<
  KeyboardEvent,
  'key' | 'ctrlKey' | 'altKey' | 'metaKey' | 'shiftKey'
> &
  Partial<Pick<KeyboardEvent, 'getModifierState'>>

/**
 * The hotkey a key press spells. Letters are lowercased (Caps Lock types `M` without Shift);
 * Shift is part of it only with a letter or a named key, since `?`, `/` and digits need Shift
 * on some layouts and not on others. AltGr is no Ctrl+Alt.
 */
export function comboOf(event: KeyLike): string {
  const key = event.key === ' ' ? 'space' : event.key.toLowerCase()
  const altGraph = event.getModifierState?.('AltGraph') ?? false
  const shiftCounts = /^[a-z]$/.test(key) || event.key.length > 1
  const parts: string[] = []
  if (event.ctrlKey && !altGraph) parts.push('ctrl')
  if (event.altKey && !altGraph) parts.push('alt')
  if (event.metaKey) parts.push('meta')
  if (event.shiftKey && shiftCounts) parts.push('shift')
  parts.push(key)
  return parts.join('+')
}

/**
 * The command a key press runs, or null. Bare keys never fire while typing in a field, nor
 * inside a dialog, a menu or a listbox (their keys are theirs); Enter and Space are left to the
 * button or link that has focus. The latest registration wins a shared hotkey.
 */
export function findHotkeyCommand(
  event: KeyboardEvent,
  commands: readonly Command[],
  isMac = isMacPlatform()
): Command | null {
  if (event.defaultPrevented || isComposing(event)) return null
  const combo = comboOf(event)
  if (event.repeat && !REPEATABLE.has(combo)) return null

  const isCommand = hasCommandModifier(event)
  if (!isCommand && (isEditableTarget(event) || isInsideOverlay(event)))
    return null
  if ((combo === 'enter' || combo === 'space') && isInteractiveTarget(event))
    return null

  for (let i = commands.length - 1; i >= 0; i--) {
    const command = commands[i]
    if (command.danger) continue
    const matches = hotkeysOf(command).some(
      (hotkey) => normaliseHotkey(hotkey, isMac) === combo
    )
    if (matches && isActive(command)) return command
  }
  return null
}

/** How a hotkey reads in the interface: `Ctrl + Maj + F`, `?`, `↓`. */
export function hotkeyLabelParts(
  hotkey: Hotkey,
  keyLabels: Partial<Record<string, string>>,
  isMac = isMacPlatform()
): string[] {
  return normaliseHotkey(hotkey, isMac)
    .split('+')
    .map(
      (part) =>
        keyLabels[part] ?? (part.length === 1 ? part.toUpperCase() : part)
    )
}
