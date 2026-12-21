import { Box } from '@chakra-ui/react'

import { Pagination } from '@/components/ui/pagination'

import { RESULTS_COLUMN_ID } from './layout/layoutIds'
import type { OpenPreview } from './results/resultRow'
import { SearchResultList } from './results/SearchResultList'
import type { SavedSearchDraft } from './saved/useSavedSearchDraft'
import { SEARCH_PAGE_SIZE } from './searchArgs'
import type { SearchState } from './searchParams'
import { SearchEmptyState } from './states/SearchEmptyState'
import { SearchErrorState } from './states/SearchErrorState'
import { SearchResultsSkeleton } from './states/SearchResultsSkeleton'
import type { SearchResults as SearchResultsData } from './useSearchResults'
import type { UpdateSearch } from './useTrackedSearchParams'

type Props = {
  state: SearchState
  updateSearch: UpdateSearch
  /** The search of the URL, run by the page (which announces its count). */
  results: SearchResultsData
  /** The search as a saved search in the making (the empty state offers an alert on it). */
  draft: SavedSearchDraft
  /** Opens the quick preview of a result (a click on its row). */
  onOpenPreview?: OpenPreview
}

/** Results of the URL's search in one of four states: loading, error, empty, list. */
export const SearchResults = ({
  state,
  updateSearch,
  results,
  draft,
  onOpenPreview,
}: Props) => {
  const { status, materials, totalCount, alert, applied, retry } = results

  const page = state.page
  const lastPage = Math.max(1, Math.ceil(totalCount / SEARCH_PAGE_SIZE))
  const goToPage = (target: number) => {
    updateSearch({ page: target })
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // The map view scrolls its column (or mobile sheet) of rows, not the page.
    document.getElementById(RESULTS_COLUMN_ID)?.scrollTo?.({ top: 0 })
  }

  return (
    <Box width="full">
      {status === 'loading' && <SearchResultsSkeleton />}

      {status === 'error' && <SearchErrorState onRetry={retry} />}

      {(status === 'empty' || status === 'stale') && (
        <SearchEmptyState
          key={state.q}
          state={state}
          applied={applied}
          updateSearch={updateSearch}
          draft={draft}
          alert={alert}
          stale={status === 'stale'}
          onRetry={retry}
        />
      )}

      {status === 'results' && (
        <>
          <SearchResultList
            materials={materials}
            firstPosition={(page - 1) * SEARCH_PAGE_SIZE + 1}
            view={state.view}
            highlightedSlug={state.highlight}
            onOpenPreview={onOpenPreview}
          />
          {lastPage > 1 && (
            <Pagination
              pageInfo={{
                hasPreviousPage: page > 1,
                hasNextPage: page < lastPage,
              }}
              totalCount={totalCount}
              pageSize={SEARCH_PAGE_SIZE}
              showPageSizeSelector={false}
              onPreviousPage={() => goToPage(page - 1)}
              onNextPage={() => goToPage(page + 1)}
            />
          )}
        </>
      )}
    </Box>
  )
}
