import { useCallback, useEffect, useRef, useState } from 'react'

import {
  fetchJournal,
  type JournalEntry,
} from '../operations/adminOperationsApi'
import { useAdminOperationsAuth } from '../operations/useAdminOperationsAuth'
import { type JournalFilters, queryOf } from './journalModel'

export interface JournalListState {
  readonly entries: readonly JournalEntry[]
  readonly nextCursor: string | null
  readonly loading: boolean
  readonly loadingMore: boolean
  readonly error: string | null
}

const EMPTY: JournalListState = {
  entries: [],
  nextCursor: null,
  loading: true,
  loadingMore: false,
  error: null,
}

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)

/**
 * The journal's lines for some filters, page after page (`nextCursor`): new filters, or
 * `reload()` (after an undo), start again from the newest line. An answer for filters no longer
 * shown is dropped.
 */
export function useAdminJournal(
  filters: JournalFilters,
  { fetchImpl }: { fetchImpl?: typeof fetch } = {}
) {
  const authOf = useAdminOperationsAuth()
  const authRef = useRef(authOf)
  authRef.current = authOf
  const [state, setState] = useState<JournalListState>(EMPTY)
  const [generation, setGeneration] = useState(0)
  const filtersKey = JSON.stringify(filters)
  const requestKey = `${filtersKey}#${generation}`
  const current = useRef(requestKey)

  useEffect(() => {
    current.current = requestKey
    setState((previous) => ({ ...previous, loading: true, error: null }))
    fetchJournal(
      queryOf(JSON.parse(filtersKey) as JournalFilters),
      authRef.current(),
      fetchImpl
    ).then(
      (page) =>
        current.current === requestKey &&
        setState({
          entries: page.items,
          nextCursor: page.nextCursor,
          loading: false,
          loadingMore: false,
          error: null,
        }),
      (error: unknown) =>
        current.current === requestKey &&
        setState({ ...EMPTY, loading: false, error: messageOf(error) })
    )
  }, [requestKey, filtersKey, fetchImpl])

  const loadMore = useCallback(async () => {
    const cursor = state.nextCursor
    if (!cursor || state.loadingMore) return
    const forKey = current.current
    setState((previous) => ({ ...previous, loadingMore: true }))
    try {
      const page = await fetchJournal(
        queryOf(JSON.parse(filtersKey) as JournalFilters, cursor),
        authRef.current(),
        fetchImpl
      )
      if (current.current !== forKey) return
      setState((previous) => ({
        ...previous,
        entries: [...previous.entries, ...page.items],
        nextCursor: page.nextCursor,
        loadingMore: false,
      }))
    } catch (error) {
      if (current.current !== forKey) return
      setState((previous) => ({
        ...previous,
        loadingMore: false,
        error: messageOf(error),
      }))
    }
  }, [state.nextCursor, state.loadingMore, filtersKey, fetchImpl])

  const reload = useCallback(() => setGeneration((value) => value + 1), [])

  return { ...state, loadMore, reload }
}
