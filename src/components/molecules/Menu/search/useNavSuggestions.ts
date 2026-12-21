import { createListCollection } from '@chakra-ui/react'
import { useCallback, useMemo } from 'react'

import { useAuth } from '@/auth/useAuth'
import { memberCircleSlugs } from '@/components/views/pooling/Search/v2/searchArgs'
import type { SearchState } from '@/components/views/pooling/Search/v2/searchParams'
import { isTenantHost } from '@/config/env'
import { useNewSearchFeature } from '@/hooks/featureFlags'
import { useNavigate } from '@/routing'

import {
  buildSuggestionItems,
  draftAfterPick,
  type SuggestionItem,
  suggestionTerm,
  suggestionUrl,
} from './suggestions'
import { useSuggestionTracking } from './suggestionTracking'
import { useRecentSearches } from './useRecentSearches'
import { useSavedSearches } from './useSavedSearches'
import { useSearchSuggestions } from './useSearchSuggestions'

type Options = {
  /** What is typed, as is. */
  draft: string
  /** The field has the focus: suggestions are only fetched then. */
  focused: boolean
  /** The search being displayed, null outside the search page. */
  currentSearch: SearchState | null
}

/**
 * Everything the nav field needs to propose suggestions (US-16): the rows of the listbox,
 * their collection, what picking one does, and whether a request is in flight.
 *
 * Suggestions only exist for the new search (`new-search` flag, members with a community):
 * the URLs they lead to (`cat=`, `in=`, `preview=`) are the new page's. Elsewhere `enabled`
 * is false and the field stays the plain form it was.
 */
export const useNavSuggestions = ({
  draft,
  focused,
  currentSearch,
}: Options) => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const trackPick = useSuggestionTracking()
  const newSearch = useNewSearchFeature()
  const enabled = newSearch && memberCircleSlugs(user).size > 0

  const term = draft.trim()
  const listening = enabled && focused
  const emptyField = listening && term === ''

  // Like the search page (COM-269), suggestions run in the app's global context: the menu's
  // context is the one that counts, so they cover the scope of the results they lead to.
  const { groups, loading } = useSearchSuggestions(draft, {
    enabled: listening,
  })
  const { recents, remember } = useRecentSearches(user?.id, emptyField)
  const saved = useSavedSearches(emptyField)

  const items = useMemo(
    () =>
      enabled
        ? buildSuggestionItems({
            q: draft,
            groups,
            recents,
            saved,
            tenant: isTenantHost(),
          })
        : [],
    [enabled, draft, groups, recents, saved]
  )
  const collection = useMemo(
    () =>
      createListCollection({
        items,
        itemToValue: (item) => item.value,
        itemToString: (item) => item.value,
      }),
    [items]
  )

  /**
   * Follow a row: remember its term, report it, navigate. Returns what the field should read
   * afterwards (see `draftAfterPick`), or null when the value names no row.
   */
  const pick = useCallback(
    (value: string): string | null => {
      const index = items.findIndex((item) => item.value === value)
      if (index < 0) {
        return null
      }
      const item: SuggestionItem = items[index]
      const picked = suggestionTerm(item)
      if (picked) {
        remember(picked)
      }
      trackPick({
        kind: item.kind,
        position: index + 1,
        query_length: term.length,
      })
      navigate(suggestionUrl(item, currentSearch, draft))

      return draftAfterPick(item, draft)
    },
    [items, remember, trackPick, term, navigate, currentSearch, draft]
  )

  /** A free-text submission is a recent search too. */
  const rememberSubmission = useCallback(
    (submitted: string) => {
      if (enabled && submitted.trim() !== '') {
        remember(submitted)
      }
    },
    [enabled, remember]
  )

  return {
    enabled,
    items,
    collection,
    loading,
    /** The empty field shows its rows under "recent" / "saved" headings. */
    grouped: term === '',
    pick,
    rememberSubmission,
  }
}
