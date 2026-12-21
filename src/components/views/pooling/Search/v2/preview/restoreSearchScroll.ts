import { RESULTS_COLUMN_ID } from '../layout/layoutIds'
import type { SearchScroll } from './searchReturn'

const SKELETON = '[data-testid="search-results-skeleton"]'
/** Past this delay, the scroll is put back as far as the page allows, or not at all. */
export const RESTORE_GIVE_UP_MS = 4000
/** The user takes over: the scroll is theirs. */
const TAKE_OVER_EVENTS = ['wheel', 'touchstart', 'keydown', 'pointerdown']

/**
 * Puts the scroll of the search back where it was when the preview sent the user to a
 * material page (COM-285).
 *
 * The search runs its query again when it mounts, so it first shows a skeleton, shorter than
 * the results: the browser's own restoration stops at its height, and nothing restores the
 * column of the map view. Each frame, this waits until the results replaced the skeleton and
 * the page (or the column) is tall enough, then scrolls. It gives up when the user scrolls,
 * clicks or types, when the search is left, or after `RESTORE_GIVE_UP_MS`.
 *
 * Returns a function that stops it.
 */
export const restoreSearchScroll = (scroll: SearchScroll): (() => void) => {
  const pathname = window.location.pathname
  const startedAt = Date.now()
  let windowDone = scroll.window <= 0
  let columnDone = !scroll.column
  let frame = 0

  const stop = () => {
    cancelAnimationFrame(frame)
    TAKE_OVER_EVENTS.forEach((type) =>
      window.removeEventListener(type, stop, true)
    )
  }

  const step = () => {
    const late = Date.now() - startedAt > RESTORE_GIVE_UP_MS
    if (window.location.pathname !== pathname) {
      stop()
      return
    }
    if (document.querySelector(SKELETON) === null) {
      if (!windowDone) {
        const room = document.documentElement.scrollHeight - window.innerHeight
        if (room >= scroll.window || late) {
          window.scrollTo({ top: scroll.window })
          windowDone = true
        }
      }
      const column = document.getElementById(RESULTS_COLUMN_ID)
      if (!columnDone && column && scroll.column) {
        const room = column.scrollHeight - column.clientHeight
        if (room >= scroll.column || late) {
          column.scrollTop = scroll.column
          columnDone = true
        }
      }
    }
    if ((windowDone && columnDone) || late) {
      stop()
      return
    }
    frame = requestAnimationFrame(step)
  }

  if (windowDone && columnDone) return stop
  TAKE_OVER_EVENTS.forEach((type) =>
    window.addEventListener(type, stop, { capture: true, passive: true })
  )
  frame = requestAnimationFrame(step)

  return stop
}
