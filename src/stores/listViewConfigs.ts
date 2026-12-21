import { ViewMode } from '@/hooks/useViewMode'
import { passerEnListe } from '@/nosCommuns/liste/affichage'

import {
  BaseFilters,
  createListViewHooks,
  createListViewStore,
  ListViewConfig,
} from './listViewStore'

interface MyMaterialsFilters extends BaseFilters {
  statusesList: ('draft' | 'paused' | 'published')[]
  searchTerms?: string
  selectedNetworkCircleSlugs?: string[]
  selectedCategoryIds?: string[]
  name?: string
  brand?: string
  model?: string
  reference?: string
}

const myMaterialsConfig: ListViewConfig<MyMaterialsFilters> = {
  availableViewModes: [ViewMode.Table, ViewMode.Card],
  defaultViewMode: ViewMode.Card,
  defaultPageSize: 16,
  pageSizeOptions: [8, 16, 32, 64],
  defaultFilters: {
    statusesList: ['published'],
    searchTerms: '',
    selectedNetworkCircleSlugs: [],
    selectedCategoryIds: [],
    name: '',
    brand: '',
    model: '',
    reference: '',
  },
  availableActions: [
    'showPausedMaterials',
    'toggleViewMode',
    'addMaterialButton',
    'importMaterial',
    'bulkActions',
  ],
  storageKey: 'my-materials-list-view',
  persistFilters: true,
  persistViewMode: true,
  persistPageSize: true,
}

interface MyCommunitiesFilters extends BaseFilters {
  statusList: string[]
  searchTerms?: string
}

const myCommunitiesConfig: ListViewConfig<MyCommunitiesFilters> = {
  availableViewModes: [ViewMode.List, ViewMode.Card, ViewMode.Table],
  defaultViewMode: ViewMode.List,
  defaultPageSize: 12,
  pageSizeOptions: [12, 24, 48],
  defaultFilters: {
    statusList: ['ok', 'pending', 'invited'],
    searchTerms: '',
  },
  availableActions: ['toggleViewMode', 'newCircleButton', 'circleMapButton'],
  storageKey: 'my-communities-list-view',
  // Nos Communs (17 décembre 2026) : la liste par défaut ; le réglage enregistré avant y passe
  // une fois.
  persistVersion: 1,
  migratePersistedState: (state, version) =>
    version < 1 ? passerEnListe(state) : state,
  persistFilters: true,
  persistViewMode: true,
  persistPageSize: true,
}

interface MyListsFilters extends BaseFilters {
  searchTerms?: string
  isPublic?: boolean
}

const myListsConfig: ListViewConfig<MyListsFilters> = {
  availableViewModes: [ViewMode.Table, ViewMode.Card],
  defaultViewMode: ViewMode.Card,
  defaultPageSize: 8,
  pageSizeOptions: [8, 16, 32],
  defaultFilters: {
    searchTerms: '',
    isPublic: undefined,
  },
  availableActions: ['toggleViewMode', 'newListButton', 'bulkActions'],
  storageKey: 'my-lists-list-view',
  persistFilters: true,
  persistViewMode: true,
  persistPageSize: true,
}

interface MyAlertsFilters extends BaseFilters {
  searchTerms?: string
  isActive?: boolean
}

const myAlertsConfig: ListViewConfig<MyAlertsFilters> = {
  availableViewModes: [ViewMode.Table, ViewMode.Card],
  defaultViewMode: ViewMode.Card,
  defaultPageSize: 9,
  pageSizeOptions: [9, 18, 36],
  defaultFilters: {
    searchTerms: '',
    isActive: undefined,
  },
  availableActions: ['toggleViewMode', 'newAlertButton', 'bulkActions'],
  storageKey: 'my-alerts-list-view',
  persistFilters: true,
  persistViewMode: true,
  persistPageSize: true,
}

interface DiscoverFilters extends BaseFilters {
  searchTerms?: string
  category?: string
  location?: string
  radius?: number
}

interface MyBookingsFilters extends BaseFilters {
  /** A view of bookingListViews.ts: the chip picked above the list. */
  view: string
  /** A period of bookingListFilters.ts. */
  period: string
  /** The list, or the planning of the bookings. */
  mode: string
  filterByMyRequests: boolean
  selectedNetworkCircleSlugs?: string[]
}

const discoverMaterialsConfig: ListViewConfig<DiscoverFilters> = {
  availableViewModes: [ViewMode.Card, ViewMode.Grid, ViewMode.Map],
  defaultViewMode: ViewMode.Grid,
  defaultPageSize: 20,
  pageSizeOptions: [20, 40, 80],
  defaultFilters: {
    searchTerms: '',
    category: '',
    location: '',
    radius: 10,
  },
  availableActions: ['toggleViewMode', 'filterButton', 'sortButton'],
  storageKey: 'discover-materials-list-view',
  persistFilters: true,
  persistViewMode: true,
  persistPageSize: true,
}

const myBookingsConfig: ListViewConfig<MyBookingsFilters> = {
  availableViewModes: [ViewMode.Table],
  defaultViewMode: ViewMode.Table,
  defaultPageSize: 15,
  pageSizeOptions: [10, 15, 25, 50],
  defaultFilters: {
    view: 'all',
    period: 'any',
    mode: 'list',
    filterByMyRequests: false,
    selectedNetworkCircleSlugs: [],
  },
  availableActions: [],
  storageKey: 'my-bookings-list-view',
  persistFilters: true,
  persistViewMode: false,
  persistPageSize: true,
  // v1: statuses are derived, no longer persisted.
  // v2: a view (chip) replaces the "show archived" switch.
  persistVersion: 2,
  migratePersistedState: (persistedState) => {
    const state = persistedState as { filters?: Record<string, unknown> }
    if (!state?.filters) {
      return state
    }
    const {
      statuses: _statuses,
      showArchived,
      ...filters
    } = state.filters as Record<string, unknown>
    return {
      ...state,
      filters: {
        ...filters,
        view:
          typeof filters.view === 'string'
            ? filters.view
            : showArchived
              ? 'finished'
              : 'all',
      },
    }
  },
}

interface MyNetworksFilters extends BaseFilters {
  statusList: string[]
  searchTerms?: string
  showDisabled: boolean
}

const myNetworksConfig: ListViewConfig<MyNetworksFilters> = {
  availableViewModes: [ViewMode.List, ViewMode.Card, ViewMode.Table],
  defaultViewMode: ViewMode.List,
  defaultPageSize: 12,
  pageSizeOptions: [12, 24, 48],
  defaultFilters: {
    statusList: ['ok', 'pending', 'invited'],
    searchTerms: '',
    showDisabled: false,
  },
  availableActions: ['toggleViewMode', 'showDisabledSwitch'],
  storageKey: 'my-networks-list-view',
  // Nos Communs (17 décembre 2026) : la liste par défaut ; le réglage enregistré avant y passe
  // une fois.
  persistVersion: 1,
  migratePersistedState: (state, version) =>
    version < 1 ? passerEnListe(state) : state,
  persistFilters: true,
  persistViewMode: true,
  persistPageSize: true,
}

export const useMyMaterialsListViewStore =
  createListViewStore(myMaterialsConfig)
export const useMyCommunitiesListViewStore =
  createListViewStore(myCommunitiesConfig)
export const useMyListsListViewStore = createListViewStore(myListsConfig)
export const useMyAlertsListViewStore = createListViewStore(myAlertsConfig)
export const useDiscoverMaterialsListViewStore = createListViewStore(
  discoverMaterialsConfig
)
export const useMyBookingsListViewStore = createListViewStore(myBookingsConfig)
export const useMyNetworksListViewStore = createListViewStore(myNetworksConfig)
export const {
  useListViewUI: useMyMaterialsListViewUI,
  useListViewFilters: useMyMaterialsListViewFilters,
  useListViewActions: useMyMaterialsListViewActions,
  useListViewConfig: useMyMaterialsListViewConfig,
} = createListViewHooks(useMyMaterialsListViewStore)

export const {
  useListViewUI: useMyCommunitiesListViewUI,
  useListViewFilters: useMyCommunitiesListViewFilters,
  useListViewActions: useMyCommunitiesListViewActions,
  useListViewConfig: useMyCommunitiesListViewConfig,
} = createListViewHooks(useMyCommunitiesListViewStore)

export const {
  useListViewUI: useMyListsListViewUI,
  useListViewFilters: useMyListsListViewFilters,
  useListViewActions: useMyListsListViewActions,
  useListViewConfig: useMyListsListViewConfig,
} = createListViewHooks(useMyListsListViewStore)

export const {
  useListViewUI: useMyAlertsListViewUI,
  useListViewFilters: useMyAlertsListViewFilters,
  useListViewActions: useMyAlertsListViewActions,
  useListViewConfig: useMyAlertsListViewConfig,
} = createListViewHooks(useMyAlertsListViewStore)

export const {
  useListViewUI: useDiscoverMaterialsListViewUI,
  useListViewFilters: useDiscoverMaterialsListViewFilters,
  useListViewActions: useDiscoverMaterialsListViewActions,
  useListViewConfig: useDiscoverMaterialsListViewConfig,
} = createListViewHooks(useDiscoverMaterialsListViewStore)

export const {
  useListViewUI: useMyBookingsListViewUI,
  useListViewFilters: useMyBookingsListViewFilters,
  useListViewActions: useMyBookingsListViewActions,
  useListViewConfig: useMyBookingsListViewConfig,
} = createListViewHooks(useMyBookingsListViewStore)

export const {
  useListViewUI: useMyNetworksListViewUI,
  useListViewFilters: useMyNetworksListViewFilters,
  useListViewActions: useMyNetworksListViewActions,
  useListViewConfig: useMyNetworksListViewConfig,
} = createListViewHooks(useMyNetworksListViewStore)

export type {
  DiscoverFilters,
  MyAlertsFilters,
  MyBookingsFilters,
  MyCommunitiesFilters,
  MyListsFilters,
  MyMaterialsFilters,
  MyNetworksFilters,
}
