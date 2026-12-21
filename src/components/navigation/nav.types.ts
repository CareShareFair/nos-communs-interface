import type { ReactNode } from 'react'
import type { IconType } from 'react-icons'

/**
 * One row of the rail. There is deliberately **no `subItems`**.
 *
 * That absence is the whole redesign in one line: the previous model carried a second level,
 * so a second level got rendered — as a horizontal segmented control above the content, on top
 * of the object's tab bar, on top of the rail. Four rows before anything a member came for.
 * With nowhere to put a nested entry, sections cannot grow a tab bar back by accident.
 *
 * An entry that needs children is not an entry: it is a *mode*, reached through a door that
 * swaps the whole rail. See {@link NavRail.footer}.
 */
export type NavEntry = {
  key: string
  label: string
  icon?: IconType
  to: string
  /** Visible but not clickable — an upcoming feature the plan does not carry yet. */
  disabled?: boolean
  /** Rendered after the label, e.g. a "Bientôt" badge. */
  badge?: ReactNode
  /** Small count after the label, e.g. "5" members. Kept as a string: it is a label, not a sum. */
  count?: string
}

/** A titled block of entries. An untitled section is the rail's first, unlabelled group. */
export type NavSection = {
  key: string
  label?: string
  entries: NavEntry[]
}

/**
 * A door out of the current rail and into another one — never a section that expands in place.
 *
 * "Réglages" is the only one today. It sits detached at the foot with a chevron precisely so it
 * reads as a threshold rather than one more destination.
 */
export type NavDoor = {
  key: string
  label: string
  icon?: IconType
  to: string
  /** The rail this door leads to, so the shell can tell "in settings" from "one click away". */
  mode: NavMode
  /**
   * The section waiting on the other side, for surfaces that can show it without swapping rails.
   *
   * This is *not* the `subItems` the model above refuses. The distinction is not pedantry: an
   * entry with children renders as a second navigation level, which is the thing that put four
   * stacked rows above the content. A door's `behind` is the same single level, previewed —
   * the rail ignores it and swaps, and only a menu, which is a stack of surfaces by nature,
   * unfolds it.
   *
   * It exists because a chevron on a row that merely navigates is a promise the row does not
   * keep: in the user menu, "Réglages" looked like it would open onto Général, SSO, Webhooks,
   * Marque blanche and Abonnement, and instead it went somewhere.
   */
  behind?: NavSection
}

export type NavRail = {
  sections: NavSection[]
  /** Shown above the persistent support block, pinned to the foot. */
  door?: NavDoor
  /** Where "← back" returns to when this rail is a mode rather than the default one. */
  backLink?: { label: string; to: string }
}

/**
 * Which rail the shell shows. Derived from the URL, never stored.
 *
 * A stored mode would be a second source of truth needing an effect to reconcile it with the
 * address bar — and every failure of that shape is the same: a link pasted into a chat opens
 * the wrong rail, Back leaves a stale one, and the first paint flashes. The URL already says
 * where we are; asking it costs nothing and cannot drift.
 */
export type NavMode = 'work' | 'settings'
