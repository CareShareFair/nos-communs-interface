import { useEffect, useState } from 'react'

import { SECTION_ALL } from './sharingTypes'

/** Keystrokes must not each trigger a server-side scope search. */
const SEARCH_DEBOUNCE_MS = 350

export interface SharingFilters {
  /** Bound to the input, updates on every keystroke. */
  searchInput: string
  setSearchInput: (value: string) => void
  /** Debounced value actually sent to the server. */
  search: string
  isSearch: boolean
  clearSearch: () => void
  filter: string
  setFilter: (value: string) => void
}

export const useSharingFilters = (): SharingFilters => {
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string>(SECTION_ALL)

  useEffect(() => {
    const timeout = setTimeout(
      () => setSearch(searchInput.trim()),
      SEARCH_DEBOUNCE_MS
    )
    return () => clearTimeout(timeout)
  }, [searchInput])

  return {
    searchInput,
    setSearchInput,
    search,
    isSearch: search !== '',
    clearSearch: () => {
      setSearchInput('')
      setSearch('')
    },
    filter,
    setFilter,
  }
}
