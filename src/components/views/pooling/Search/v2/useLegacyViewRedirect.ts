import { parseAsString, useQueryState } from 'nuqs'
import { useEffect } from 'react'

import { LEGACY_VIEWS, type SearchView } from './searchParams'

/** The view a legacy `view=` value now means, or null when the value is current or absent. */
export const legacyViewSuccessor = (raw: string | null): SearchView | null =>
  raw !== null && Object.hasOwn(LEGACY_VIEWS, raw) ? LEGACY_VIEWS[raw] : null

/**
 * Rewrites a legacy `view=` of the URL (`list`, `mixed`) as the view it now means, in place
 * (no history entry, no telemetry: the user did not change the view). The page already shows
 * the successor, the parser reads it so; this only fixes what the address bar says.
 */
export const useLegacyViewRedirect = (
  fix: (view: SearchView) => void
): void => {
  const [raw] = useQueryState('view', parseAsString)
  const successor = legacyViewSuccessor(raw)

  useEffect(() => {
    if (successor) {
      fix(successor)
    }
  }, [successor, fix])
}
