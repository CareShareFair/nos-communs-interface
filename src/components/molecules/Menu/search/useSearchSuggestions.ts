import { useApolloClient } from '@apollo/client/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import { NavSearchSuggestionsDocument } from '@/graphql/api/generated'
import { useDebouncedCallback } from '@/hooks/useDebouncedCallback'

import {
  EMPTY_SUGGESTION_GROUPS,
  parseSuggestionGroups,
  type SuggestionGroups,
} from './suggestionGroups'

/** A keystroke waits this long for the next one before asking the API. */
export const SUGGESTIONS_DEBOUNCE_MS = 250
/** Rows asked for in all (the API spreads them over its four groups). */
export const SUGGESTIONS_LIMIT = 8

type Options = {
  /** Nothing is asked while false (field not focused, feature off). */
  enabled: boolean
}

export type SearchSuggestionsResult = {
  /** Groups for the latest answered text (see the hook for what is shown meanwhile). */
  groups: SuggestionGroups
  /** An answer for the current text is still awaited. */
  loading: boolean
}

type Answer = { q: string; groups: SuggestionGroups }

const NO_ANSWER: Answer = { q: '', groups: EMPTY_SUGGESTION_GROUPS }

/**
 * Suggestions for what is typed (`materialSearchSuggestions`), debounced by
 * `SUGGESTIONS_DEBOUNCE_MS`. Every new text aborts the request in flight and an answer that
 * arrives for an older text is dropped, so the list never shows the suggestions of a
 * previous keystroke. No per-request context header: like the search page, suggestions run in
 * the app's global context, so they match the search the field drives (same scope, same
 * prices). `no-cache`: the API caches answers itself.
 *
 * While the next answer is awaited, the previous groups stay when the text only got longer
 * (refining "cha" into "chai"), and clear otherwise.
 */
export const useSearchSuggestions = (
  q: string,
  { enabled }: Options
): SearchSuggestionsResult => {
  const client = useApolloClient()
  const [answer, setAnswer] = useState<Answer>(NO_ANSWER)

  const controllerRef = useRef<AbortController | null>(null)
  const sequenceRef = useRef(0)

  const cancel = useCallback(() => {
    controllerRef.current?.abort()
    controllerRef.current = null
    sequenceRef.current += 1
  }, [])

  const fetchFor = useCallback(
    async (term: string) => {
      cancel()
      const controller = new AbortController()
      controllerRef.current = controller
      const sequence = sequenceRef.current

      let groups = EMPTY_SUGGESTION_GROUPS
      try {
        const { data } = await client.query({
          query: NavSearchSuggestionsDocument,
          // The new search page hides my materials by default: so do its suggestions,
          // or a category would announce more than the page it opens lists.
          variables: { q: term, limit: SUGGESTIONS_LIMIT, excludeMine: true },
          context: { fetchOptions: { signal: controller.signal } },
          fetchPolicy: 'no-cache',
        })
        groups = parseSuggestionGroups(
          data?.materialSearchSuggestions?.groupsJson
        )
      } catch {
        // A failed or aborted request proposes nothing but the free-text search.
      }
      if (sequence === sequenceRef.current) {
        setAnswer({ q: term, groups })
      }
    },
    [client, cancel]
  )

  const debounced = useDebouncedCallback(fetchFor, SUGGESTIONS_DEBOUNCE_MS)

  const term = q.trim()
  useEffect(() => {
    if (!enabled || term === '') {
      debounced.cancel()
      cancel()
      return
    }
    debounced.run(term)
  }, [term, enabled, debounced, cancel])

  useEffect(() => () => cancel(), [cancel])

  const awaiting = enabled && term !== '' && answer.q !== term
  const refining = answer.q !== '' && term.startsWith(answer.q)

  return {
    groups: !awaiting || refining ? answer.groups : EMPTY_SUGGESTION_GROUPS,
    loading: awaiting,
  }
}
