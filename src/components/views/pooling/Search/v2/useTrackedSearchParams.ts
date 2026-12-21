import { useCallback } from 'react'

import { useTracking } from '@/hooks/useTracking'

import {
  type SearchState,
  type SearchStatePatch,
  type SearchUpdateOptions,
  useSearchParamsV2,
} from './searchParams'
import { searchPatchEvents } from './tracking'

export type UpdateSearchOptions = SearchUpdateOptions & {
  /**
   * An automatic correction (a scope the API cannot apply, a context I may not use): the URL
   * is fixed in place (`replace`) and no filter event is reported, the user did nothing.
   */
  correction?: boolean
}

export type UpdateSearch = (
  patch: SearchStatePatch,
  options?: UpdateSearchOptions
) => void

/**
 * The page's single entry point to change the search: writes the URL (restarting
 * pagination when the results change) and reports filter and view changes, so no control
 * has to remember to emit `search_filter_applied` / `search_view_changed` itself.
 */
export const useTrackedSearchParams = (): [SearchState, UpdateSearch] => {
  const [state, setSearch] = useSearchParamsV2()
  const { captureEvent } = useTracking()

  const updateSearch = useCallback<UpdateSearch>(
    (patch, { correction = false, history } = {}) => {
      if (!correction) {
        for (const { event, properties } of searchPatchEvents(state, patch)) {
          captureEvent(event, properties)
        }
      }
      void setSearch(patch, {
        history: correction ? 'replace' : history,
      })
    },
    [state, setSearch, captureEvent]
  )

  return [state, updateSearch]
}
