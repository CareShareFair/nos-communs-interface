import type { MouseEvent } from 'react'

import { RESULTS_COLUMN_ID } from '../layout/layoutIds'
import { isModifiedClick } from '../results/resultRow'

/**
 * Way back from a material page to the search that previewed it (COM-285).
 *
 * The preview opens the page with a push, so the search — with `?preview=<slug>` — is the
 * previous history entry. The page cannot read that entry, so the preview leaves a note in
 * `sessionStorage` when one of its links is followed: the page then knows that "Retour" means
 * "back to the search, preview open".
 *
 * The note is read twice, by two readers:
 * - the material page claims it on arrival (`claimSearchReturn`). A claimed note means
 *   nothing to a later visit of the page (reached from the menu, a booking, a bookmark…);
 * - the search takes it when it mounts again (`takeSearchReturn`), whether by Back or by the
 *   page's "Retour" button, to put its scroll back and to tell this return from a shared
 *   link. It then forgets it.
 */

const KEY = 'communo.search.v2.returnTo'

/** Scroll of the search when the preview was left: the page's and the map view's column. */
export type SearchScroll = {
  window: number
  /** `null` when the view has no column of rows (grid and list views). */
  column: number | null
}

export type SearchReturn = {
  slug: string
  /** Path and query of the search, the preview included. */
  url: string
  scroll: SearchScroll
  /** Read by the material page already. */
  claimed: boolean
}

const storage = (): Storage | null => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

const currentUrl = (): string =>
  `${window.location.pathname}${window.location.search}`

const write = (note: SearchReturn): void => {
  try {
    storage()?.setItem(KEY, JSON.stringify(note))
  } catch {
    // Quota or privacy mode: the page then behaves as if reached directly.
  }
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value)

const parseScroll = (value: unknown): SearchScroll => {
  if (typeof value !== 'object' || value === null) {
    return { window: 0, column: null }
  }
  const scroll = value as Record<string, unknown>

  return {
    window: isNumber(scroll.window) ? scroll.window : 0,
    column: isNumber(scroll.column) ? scroll.column : null,
  }
}

const read = (): SearchReturn | null => {
  let raw: string | null | undefined
  try {
    raw = storage()?.getItem(KEY)
  } catch {
    return null
  }
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const note = parsed as Record<string, unknown>
    if (typeof note.slug !== 'string' || typeof note.url !== 'string') {
      return null
    }

    return {
      slug: note.slug,
      url: note.url,
      scroll: parseScroll(note.scroll),
      claimed: note.claimed === true,
    }
  } catch {
    // Not ours.
    return null
  }
}

/**
 * Called when the preview of `slug` sends the user to its page (`click`: the link's click).
 * A ctrl/cmd/shift or middle click opens the page in another tab or window: this tab stays on
 * the search, so there is no way back to remember.
 */
export const rememberSearchReturn = (
  slug: string,
  click?: MouseEvent
): void => {
  if (typeof window === 'undefined' || (click && isModifiedClick(click))) {
    return
  }
  const column = document.getElementById(RESULTS_COLUMN_ID)
  write({
    slug,
    url: currentUrl(),
    scroll: {
      window: window.scrollY,
      column: column ? column.scrollTop : null,
    },
    claimed: false,
  })
}

/**
 * For the material page of `slug`, on arrival: the note the preview left for it, null when
 * the page was reached another way. The note is claimed whatever its slug, so that only this
 * arrival sees it.
 */
export const claimSearchReturn = (slug: string): SearchReturn | null => {
  const note = read()
  if (!note || note.claimed) return null
  write({ ...note, claimed: true })

  return note.slug === slug ? note : null
}

/**
 * For the search, when it mounts: the note left when this very search sent the user to a
 * page (`url`: the search's path and query now), null otherwise. The note is forgotten.
 */
export const takeSearchReturn = (
  url: string = currentUrl()
): SearchReturn | null => {
  const note = read()
  clearSearchReturn()

  return note && note.url === url ? note : null
}

export const clearSearchReturn = (): void => {
  try {
    storage()?.removeItem(KEY)
  } catch {
    // Nothing to clear.
  }
}
