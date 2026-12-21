import { useEffect, useRef } from 'react'

import { useIsSwitchingContext } from '@/contexts/SwitchContextContext'

/**
 * Re-run a search query when the context it was made in changes.
 *
 * The context travels as the `X-Communo-Context-Iri` header the Apollo middleware adds from
 * the global context: `useQuery` sends a request only when its variables change, and the
 * query is `no-cache`, so a refetch is the only way to get the new context's scope and prices.
 *
 * A switch from the app's menu (`useSwitchContext`) clears the store and refetches every
 * active query itself, right after it notifies the new context: while it is under way, this
 * hook stands down, so the search is not fetched twice (and the first fetch cancelled by the
 * store reset). It refetches on its own when the context changes without such a switch — a
 * cross-tab sync, a Mercure event.
 */
export const useRefetchOnChange = (
  value: string | null,
  refetch: () => Promise<unknown>
) => {
  const lastRef = useRef(value)
  const switching = useIsSwitchingContext()

  useEffect(() => {
    if (lastRef.current === value) {
      return
    }
    lastRef.current = value
    if (switching) {
      return
    }
    refetch().catch(() => undefined)
  }, [value, refetch, switching])
}
