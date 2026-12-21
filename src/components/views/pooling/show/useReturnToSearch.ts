import { useCallback, useEffect, useState } from 'react'

import {
  claimSearchReturn,
  type SearchReturn,
} from '@/components/views/pooling/Search/v2/preview/searchReturn'
import { useNavigate } from '@/routing'

export type ReturnToSearch = {
  /** The page was opened from the search's preview of this very material. */
  enabled: boolean
  /** Back to the search, its preview open and its scroll kept. */
  goBack: () => void
}

/**
 * The way back to the search that previewed this material (COM-285), taken by the "Retour" of
 * the period step when the preview's "Réserver" opened it. The page has no button of its own:
 * the browser's Back does the same. The preview pushed the page, so going back one entry lands
 * on the search with `?preview=<slug>`; the search then puts its scroll back
 * (`restoreSearchScroll`). A page without history behind it navigates to the search URL the
 * preview left instead.
 *
 * The note is claimed on arrival: a later visit of this page, reached another way, has no
 * way back to the search (nor has a reload of it, whose browser Back still works).
 * Read after mount: the note lives in `sessionStorage`, which the server render cannot see.
 */
export const useReturnToSearch = (slug: string | undefined): ReturnToSearch => {
  const navigate = useNavigate()
  const [entry, setEntry] = useState<SearchReturn | null>(null)

  useEffect(() => {
    const claimed = slug ? claimSearchReturn(slug) : null
    // Development runs effects twice: the second run finds the note claimed, and keeps what
    // the first one read. Another material (same page, new slug) has no way back.
    setEntry(
      (previous) => claimed ?? (previous?.slug === slug ? previous : null)
    )
  }, [slug])

  const goBack = useCallback(() => {
    if (!entry) return
    // The note stays: the search reads it (its scroll) when it mounts, then forgets it.
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(entry.url)
    }
  }, [entry, navigate])

  return { enabled: entry !== null, goBack }
}
