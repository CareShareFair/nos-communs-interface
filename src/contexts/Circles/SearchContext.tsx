import { useQueryStates } from 'nuqs'
import React, {
  createContext,
  ReactNode,
  use,
  useCallback,
  useMemo,
} from 'react'

import {
  searchParamsParsers,
  type SearchState,
} from '@/components/views/pooling/Search/v2/searchParams'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { useLocation, useNavigate } from '@/routing'

import { navSearchUrl } from './navSearchUrl'

type SearchContextProps = {
  /** Term of the search being displayed (`q` of the URL); empty outside the search page. */
  searchTerms: string
  /** The search being displayed, null outside the search page. */
  currentSearch: SearchState | null
  /** Start a search for `terms`, keeping the context of the current search if any. */
  handleSubmit: (terms: string) => void
  /** Clear the term (keeping the context of the current search if any). */
  resetSearchTerms: () => void
}

const SearchContext = createContext<SearchContextProps | undefined>(undefined)

type Props = {
  children: ReactNode
}

/**
 * Bridge between the nav search field and the search page. The URL is the only state:
 * the term shown is the `q` of the search page and a submission navigates to a new URL
 * (see `navSearchUrl`).
 */
export const SearchProvider: React.FC<Props> = ({ children }) => {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [search] = useQueryStates(searchParamsParsers)
  const currentSearch = pathname === PoolingRoutes.Search ? search : null

  const handleSubmit = useCallback(
    (terms: string) => navigate(navSearchUrl(terms, currentSearch)),
    [navigate, currentSearch]
  )

  const resetSearchTerms = useCallback(() => handleSubmit(''), [handleSubmit])

  const value = useMemo(
    () => ({
      searchTerms: currentSearch?.q ?? '',
      currentSearch,
      handleSubmit,
      resetSearchTerms,
    }),
    [currentSearch, handleSubmit, resetSearchTerms]
  )

  return (
    <SearchContext.Provider value={value}>{children}</SearchContext.Provider>
  )
}

export const useSearch = (): SearchContextProps => {
  const context = use(SearchContext)
  if (!context) {
    throw new Error('useSearch must be used within an SearchProvider')
  }
  return context
}
