import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { ViewMode } from '@/hooks/useViewMode'

export type ViewModeType =
  ViewMode.List | ViewMode.Table | ViewMode.Card | ViewMode.Grid | ViewMode.Map
export type FilterValue =
  string | number | boolean | string[] | Date | null | undefined

export interface BaseFilters {
  [key: string]: FilterValue
}

export interface BaseAction {
  key: string
  component: React.ReactNode
}

export interface ListViewConfig<TFilters extends BaseFilters = BaseFilters> {
  availableViewModes: ViewModeType[]
  defaultViewMode: ViewModeType
  defaultPageSize: number
  pageSizeOptions: number[]
  defaultFilters: TFilters
  availableActions: string[]
  storageKey: string
  persistFilters?: boolean
  persistViewMode?: boolean
  persistPageSize?: boolean
  /** Bump with `migrate` when the shape of the persisted state changes. */
  persistVersion?: number
  migratePersistedState?: (persistedState: unknown, version: number) => unknown
}

export interface ListViewState<TFilters extends BaseFilters = BaseFilters> {
  viewMode: ViewModeType
  pageSize: number
  currentPage: number
  filters: TFilters
  isFiltersOpen: boolean
  visibleActions: Set<string>
  isLoading: boolean
  modals: Record<string, boolean>
}

export interface ListViewActions<TFilters extends BaseFilters = BaseFilters> {
  setViewMode: (mode: ViewModeType) => void
  setPageSize: (size: number) => void
  setCurrentPage: (page: number) => void
  resetPagination: () => void
  handlePageSizeChange: (size: number) => void
  setFilter: <K extends keyof TFilters>(key: K, value: TFilters[K]) => void
  updateFilters: (filters: Partial<TFilters>) => void
  resetFilters: () => void
  setFiltersOpen: (isOpen: boolean) => void
  toggleFilters: () => void
  setActionVisible: (actionKey: string, visible: boolean) => void
  toggleAction: (actionKey: string) => void
  setModalOpen: (modalKey: string, isOpen: boolean) => void
  toggleModal: (modalKey: string) => void
  setLoading: (loading: boolean) => void
  reset: () => void
}

export type ListViewStore<TFilters extends BaseFilters = BaseFilters> =
  ListViewState<TFilters> &
    ListViewActions<TFilters> & {
      config: ListViewConfig<TFilters>
    }

export function createListViewStore<TFilters extends BaseFilters = BaseFilters>(
  config: ListViewConfig<TFilters>
) {
  return create<ListViewStore<TFilters>>()(
    persist(
      (set, get) => ({
        config,
        viewMode: config.defaultViewMode,
        pageSize: config.defaultPageSize,
        currentPage: 1,
        filters: { ...config.defaultFilters },
        isFiltersOpen: false,
        visibleActions: new Set(config.availableActions),
        isLoading: false,
        modals: {},

        setViewMode: (mode) => {
          if (config.availableViewModes.includes(mode)) {
            set({ viewMode: mode })
          }
        },

        setPageSize: (size) => set({ pageSize: size }),
        setCurrentPage: (page) => set({ currentPage: page }),
        resetPagination: () => set({ currentPage: 1 }),
        handlePageSizeChange: (size) => set({ pageSize: size, currentPage: 1 }),

        setFilter: (key, value) =>
          set((state) => ({
            filters: { ...state.filters, [key]: value },
          })),

        updateFilters: (newFilters) =>
          set((state) => ({
            filters: { ...state.filters, ...newFilters },
          })),

        resetFilters: () => set({ filters: { ...config.defaultFilters } }),

        setFiltersOpen: (isOpen) => set({ isFiltersOpen: isOpen }),
        toggleFilters: () =>
          set((state) => ({ isFiltersOpen: !state.isFiltersOpen })),

        setActionVisible: (actionKey, visible) =>
          set((state) => {
            const newVisibleActions = new Set(state.visibleActions)
            if (visible) {
              newVisibleActions.add(actionKey)
            } else {
              newVisibleActions.delete(actionKey)
            }
            return { visibleActions: newVisibleActions }
          }),

        toggleAction: (actionKey) =>
          set((state) => {
            const newVisibleActions = new Set(state.visibleActions)
            if (newVisibleActions.has(actionKey)) {
              newVisibleActions.delete(actionKey)
            } else {
              newVisibleActions.add(actionKey)
            }
            return { visibleActions: newVisibleActions }
          }),

        setModalOpen: (modalKey, isOpen) =>
          set((state) => ({
            modals: { ...state.modals, [modalKey]: isOpen },
          })),

        toggleModal: (modalKey) =>
          set((state) => ({
            modals: {
              ...state.modals,
              [modalKey]: !state.modals[modalKey],
            },
          })),

        setLoading: (loading) => set({ isLoading: loading }),

        reset: () =>
          set({
            viewMode: config.defaultViewMode,
            pageSize: config.defaultPageSize,
            currentPage: 1,
            filters: { ...config.defaultFilters },
            isFiltersOpen: false,
            visibleActions: new Set(config.availableActions),
            isLoading: false,
            modals: {},
          }),
      }),
      {
        name: config.storageKey,
        version: config.persistVersion ?? 0,
        migrate: (persistedState, version) =>
          (config.migratePersistedState
            ? config.migratePersistedState(persistedState, version)
            : persistedState) as ListViewStore<TFilters>,
        partialize: (state) => {
          const partialState: any = {}

          if (config.persistViewMode !== false) {
            partialState.viewMode = state.viewMode
          }

          if (config.persistPageSize !== false) {
            partialState.pageSize = state.pageSize
          }

          if (config.persistFilters !== false) {
            partialState.filters = state.filters
          }

          return partialState
        },
      }
    )
  )
}

export function createListViewHooks<TFilters extends BaseFilters = BaseFilters>(
  useStore: () => ListViewStore<TFilters>
) {
  const useListViewUI = () => {
    const store = useStore()
    return {
      viewMode: store.viewMode,
      pageSize: store.pageSize,
      currentPage: store.currentPage,
      isLoading: store.isLoading,
      modals: store.modals,
      setViewMode: store.setViewMode,
      setPageSize: store.setPageSize,
      setCurrentPage: store.setCurrentPage,
      resetPagination: store.resetPagination,
      handlePageSizeChange: store.handlePageSizeChange,
      setModalOpen: store.setModalOpen,
      toggleModal: store.toggleModal,
      setLoading: store.setLoading,
    }
  }

  const useListViewFilters = () => {
    const store = useStore()
    return {
      filters: store.filters,
      isFiltersOpen: store.isFiltersOpen,
      setFilter: store.setFilter,
      updateFilters: store.updateFilters,
      resetFilters: store.resetFilters,
      setFiltersOpen: store.setFiltersOpen,
      toggleFilters: store.toggleFilters,
    }
  }

  const useListViewActions = () => {
    const store = useStore()
    return {
      visibleActions: store.visibleActions,
      setActionVisible: store.setActionVisible,
      toggleAction: store.toggleAction,
    }
  }

  const useListViewConfig = () => {
    const store = useStore()
    return {
      config: store.config,
      availableViewModes: store.config.availableViewModes,
      pageSizeOptions: store.config.pageSizeOptions,
      reset: store.reset,
    }
  }

  return {
    useListViewUI,
    useListViewFilters,
    useListViewActions,
    useListViewConfig,
  }
}

export function useListViewActions<TFilters extends BaseFilters = BaseFilters>(
  useStore: () => ListViewStore<TFilters>
) {
  const store = useStore()

  return {
    ...store,

    toggleViewMode: () => {
      const currentIndex = store.config.availableViewModes.indexOf(
        store.viewMode
      )
      const nextIndex =
        (currentIndex + 1) % store.config.availableViewModes.length
      store.setViewMode(store.config.availableViewModes[nextIndex])
    },

    canUseViewMode: (mode: ViewModeType) =>
      store.config.availableViewModes.includes(mode),
    isViewModeActive: (mode: ViewModeType) => store.viewMode === mode,
    isModalOpen: (modalKey: string) => Boolean(store.modals[modalKey]),
    isActionVisible: (actionKey: string) => store.visibleActions.has(actionKey),
  }
}
