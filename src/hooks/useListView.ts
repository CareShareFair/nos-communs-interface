import { useMemo } from 'react'

import { BaseFilters, ListViewStore } from '@/stores/listViewStore'

import { usePagination } from './usePagination'

interface UseListViewOptions<TFilters extends BaseFilters> {
  useStore: () => ListViewStore<TFilters>
  transformFilters?: (filters: TFilters) => any
  transformPagination?: (paginationVars: any) => any
}

export function useListView<TFilters extends BaseFilters>({
  useStore,
  transformFilters,
  transformPagination,
}: UseListViewOptions<TFilters>) {
  const store = useStore()
  const ui = store
  const filters = store
  const actions = store
  const config = store

  const pagination = usePagination({ pageSize: ui.pageSize })

  const queryVariables = useMemo(() => {
    const baseVariables = {
      ...pagination.variables,
      nbToFetch: ui.pageSize,
    }

    const filtersData = transformFilters
      ? transformFilters(filters.filters)
      : filters.filters
    const paginationData = transformPagination
      ? transformPagination(baseVariables)
      : baseVariables

    return {
      ...paginationData,
      ...filtersData,
    }
  }, [
    pagination.variables,
    ui.pageSize,
    filters.filters,
    transformFilters,
    transformPagination,
  ])

  const handlePageSizeChange = (newPageSize: number) => {
    ui.handlePageSizeChange(newPageSize)
    pagination.resetPagination()
  }

  const toggleViewMode = () => {
    const currentIndex = config.config.availableViewModes.indexOf(ui.viewMode)
    const nextIndex =
      (currentIndex + 1) % config.config.availableViewModes.length
    ui.setViewMode(config.config.availableViewModes[nextIndex])
  }

  const isViewModeActive = (mode: string) => ui.viewMode === mode
  const canUseViewMode = (mode: string) =>
    config.config.availableViewModes.includes(mode as any)

  return {
    ui,
    filters,
    actions,
    config,
    queryVariables,
    pagination,
    handlePageSizeChange,
    toggleViewMode,
    isViewModeActive,
    canUseViewMode,
    goToNextPage: pagination.goToNextPage,
    goToPreviousPage: pagination.goToPreviousPage,
    resetPagination: pagination.resetPagination,
  }
}
