import { useCallback } from 'react'

import { useTracking } from '@/hooks/useTracking'

import type { SuggestionKind } from './suggestions'

/**
 * `search_suggestion_picked`: a row of the nav field's suggestions was picked. Like the other
 * search events, no identifier is sent — only the kind of row, its rank (1-based) and how
 * much was typed to get it.
 */
export type SuggestionPickedProperties = {
  kind: SuggestionKind
  position: number
  query_length: number
}

export const useSuggestionTracking = () => {
  const { captureEvent } = useTracking()

  return useCallback(
    (properties: SuggestionPickedProperties) =>
      captureEvent('search_suggestion_picked', properties),
    [captureEvent]
  )
}
