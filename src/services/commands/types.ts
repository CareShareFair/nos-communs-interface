import type { ComponentType } from 'react'

/**
 * Where a command applies. `global`: everywhere in the admin. `list`: while an admin list is on
 * screen. `peek`: while a list's side preview is open. A bare-key hotkey of `list` or `peek`
 * scope is ignored when focus is in a field, a dialog, a menu or a listbox.
 */
export type CommandScope = 'global' | 'list' | 'peek'

/** The palette's sections, in display order. */
export const COMMAND_GROUPS = [
  'navigation',
  'views',
  'filters',
  'selection',
  'list',
  'peek',
  'records',
  'help',
] as const

export type CommandGroup = (typeof COMMAND_GROUPS)[number]

/**
 * A hotkey, lowercase, modifiers first: `j`, `shift+x`, `arrowdown`, `enter`, `escape`, `/`,
 * `[`, `1`, `?`, `ctrl+shift+f`, `mod+k` (`mod`: Cmd on macOS, Ctrl elsewhere). Shift only
 * counts with letters and named keys: `?`, `/` or a digit are matched whatever layout needs
 * Shift to type them.
 */
export type Hotkey = string

export interface Command {
  /** Stable and free of personal data: it is sent with `command_executed`. */
  readonly id: string
  /** Translated: what the palette lists. */
  readonly title: string
  /** More words that find the command in the palette. */
  readonly keywords?: readonly string[]
  readonly group: CommandGroup
  readonly icon?: ComponentType
  /** Key(s) that run the command outside the palette; the first one is shown as its hint. */
  readonly hotkey?: Hotkey | readonly Hotkey[]
  /** After a double-Shift, this bare letter runs the command (navigation). */
  readonly leaderKey?: string
  readonly scope: CommandScope
  /** Evaluated when the palette opens and at each hotkey: false hides and disables it. */
  readonly when?: () => boolean
  readonly run: () => void
  /**
   * Opens a confirmation rather than acting: never bound to a hotkey (the registry drops it),
   * so that no keystroke alone can impersonate, disable or delete.
   */
  readonly danger?: boolean
  /** A shortcut only: listed in the help, left out of the palette (j, k, x…). */
  readonly hidden?: boolean
}

export const hotkeysOf = (command: Pick<Command, 'hotkey'>): Hotkey[] =>
  command.hotkey === undefined
    ? []
    : typeof command.hotkey === 'string'
      ? [command.hotkey]
      : [...command.hotkey]
