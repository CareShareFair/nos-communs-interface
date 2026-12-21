import { useCallback, useEffect, useRef } from 'react'

import type { OpenPreview } from '../results/resultRow'
import { useSearchTracking } from '../tracking'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { restoreSearchScroll } from './restoreSearchScroll'
import { takeSearchReturn } from './searchReturn'

export type SearchPreviewControls = {
  /** Slug previewed (`?preview=`), null when closed. */
  slug: string | null
  /**
   * Open from a result (its row, or its pin on the map): `trigger` gets the focus back on
   * close; `position` is 1-based.
   */
  open: OpenPreview
  close: () => void
  /** Element focused when the preview closes (`finalFocusEl` of the drawer). */
  finalFocusEl: () => HTMLElement | null
}

const previewTriggers = (): HTMLElement[] =>
  Array.from(document.querySelectorAll<HTMLElement>('[aria-haspopup="dialog"]'))

/**
 * The result row (a link to its page) or the map pin that opens the preview of `slug`. Null
 * when the result left the page meanwhile (new search behind the preview).
 */
const resultOf = (slug: string): HTMLElement | null => {
  const row = previewTriggers().find(
    (element) =>
      element instanceof HTMLAnchorElement &&
      new URL(element.href, window.location.href).pathname.endsWith(
        `/${encodeURIComponent(slug)}`
      )
  )

  return (
    row ??
    document.querySelector<HTMLElement>(
      `[data-testid="search-map-pin"][data-slug="${CSS.escape(slug)}"]`
    )
  )
}

/**
 * The quick preview lives in the URL (`?preview=<slug>`), so a preview can be shared and
 * survives a reload.
 *
 * Opening from a result pushes a history entry: Back closes the preview (what a phone user
 * expects of a sheet), and the close button goes back the same way so both leave the same
 * history. A preview that came with the URL (shared link, reload) is closed in place.
 */
export const useSearchPreview = (
  slug: string | null,
  updateSearch: UpdateSearch
): SearchPreviewControls => {
  const track = useSearchTracking()
  const triggerRef = useRef<HTMLElement | null>(null)
  // A preview opened from the map: its pin may have been rebuilt meanwhile (a group re-formed).
  const fromMapRef = useRef<string | null>(null)
  // Whether the current preview has its own history entry (opened from a result).
  const pushedRef = useRef(false)

  // On arrival, once (the ref survives development's double run of effects).
  const initialSlugRef = useRef<string | null | undefined>(slug)
  useEffect(() => {
    if (initialSlugRef.current === undefined) return
    const initialSlug = initialSlugRef.current
    initialSlugRef.current = undefined
    // Back from the page this preview sent the user to (COM-285): its scroll is put back.
    const back = takeSearchReturn()
    if (back) {
      restoreSearchScroll(back.scroll)
    }
    // A preview in the URL on arrival was opened by the link itself (shared, reloaded) —
    // unless it is the one the user left for its page and came back to.
    if (initialSlug && back?.slug !== initialSlug) {
      track('search_preview_opened', { source: 'url' })
    }
  }, [track])

  // The slug last previewed: the drawer asks where the focus goes once it closed.
  const lastSlugRef = useRef(slug)
  useEffect(() => {
    if (slug) {
      lastSlugRef.current = slug
    }
  }, [slug])

  // Closed by Back (or any URL change): the entry is gone.
  useEffect(() => {
    if (!slug) {
      pushedRef.current = false
    }
  }, [slug])

  const open = useCallback<SearchPreviewControls['open']>(
    (target, trigger, position, source = 'card') => {
      triggerRef.current = trigger
      fromMapRef.current = source === 'map' ? target : null
      pushedRef.current = true
      track('search_preview_opened', { source, position })
      updateSearch({ preview: target }, { history: 'push' })
    },
    [track, updateSearch]
  )

  const close = useCallback(() => {
    if (pushedRef.current) {
      pushedRef.current = false
      window.history.back()
      return
    }
    updateSearch({ preview: null }, { history: 'replace' })
  }, [updateSearch])

  const finalFocusEl = useCallback(() => {
    const trigger = triggerRef.current
    if (trigger?.isConnected) {
      return trigger
    }
    // Opened from the map: back to a pin of the result if it is still on the map.
    const slug = fromMapRef.current
    if (slug) {
      return document.querySelector<HTMLElement>(
        `[data-testid="search-map-pin"][data-slug="${CSS.escape(slug)}"]`
      )
    }

    // No trigger (the search mounted again with the preview open, coming back from the
    // material page): the row of the result, or else its pin.
    return lastSlugRef.current ? resultOf(lastSlugRef.current) : null
  }, [])

  return { slug, open, close, finalFocusEl }
}
