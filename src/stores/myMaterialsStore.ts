import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { ViewMode } from '@/hooks/useViewMode'

type MyMaterialsViewMode = ViewMode.List | ViewMode.Table | ViewMode.Card

type MaterialStatus = 'draft' | 'paused' | 'published'

interface MyMaterialFilters {
  statusesList: MaterialStatus[]
  selectedNetworkCircleSlugs?: string[]
  selectedCategoryIds?: string[]
  searchTerms?: string
  name?: string
  brand?: string
  model?: string
  reference?: string
}

interface MyMaterialsState {
  // UI States
  isImportModalOpen: boolean
  pageSize: number
  viewMode: MyMaterialsViewMode
  showPausedMaterials: boolean

  // Filters
  filters: MyMaterialFilters

  // Pagination
  currentPage: number
}

interface MyMaterialsActions {
  // UI Actions
  setIsImportModalOpen: (isOpen: boolean) => void
  setPageSize: (size: number) => void
  setViewMode: (mode: MyMaterialsViewMode) => void
  setShowPausedMaterials: (show: boolean) => void

  // Filter Actions
  updateFilters: (filters: Partial<MyMaterialFilters>) => void
  resetFilters: () => void

  // Pagination Actions
  setCurrentPage: (page: number) => void
  resetPagination: () => void

  // Combined Actions
  handlePageSizeChange: (size: number) => void
}

type MyMaterialsStore = MyMaterialsState & MyMaterialsActions

const DEFAULT_PAGE_SIZE = 16

/*
 * Nos Communs (14 décembre 2026), étude parcours, lot B : « Mon matériel » montre par défaut
 * TOUS les objets de la personne, brouillons et objets en pause compris (chaque carte porte son
 * bandeau « Brouillon » ou « En pause »). Avant, seuls les objets publiés s'affichaient :
 * Christine, qui avait commencé un objet ou ajouté des objets depuis le catalogue (créés en
 * brouillon), ne les retrouvait pas. Le filtre permet toujours de n'afficher que les publiés.
 */
const TOUS_LES_STATUTS: MaterialStatus[] = ['draft', 'paused', 'published']

const defaultFilters: MyMaterialFilters = {
  statusesList: TOUS_LES_STATUTS,
  selectedNetworkCircleSlugs: [],
  selectedCategoryIds: [],
  searchTerms: '',
  name: '',
  brand: '',
  model: '',
  reference: '',
}

export const useMyMaterialsStore = create<MyMaterialsStore>()(
  persist(
    (set, _get) => ({
      // Initial State
      isImportModalOpen: false,
      pageSize: DEFAULT_PAGE_SIZE,
      // Nos Communs (17 décembre 2026) : la liste par défaut.
      viewMode: ViewMode.List,
      showPausedMaterials: true,
      filters: defaultFilters,
      currentPage: 1,

      // UI Actions
      setIsImportModalOpen: (isOpen) => set({ isImportModalOpen: isOpen }),

      setPageSize: (size) => set({ pageSize: size }),

      setViewMode: (mode) => set({ viewMode: mode }),

      setShowPausedMaterials: (show) =>
        set((state) => {
          const newStatusesList: MaterialStatus[] = show
            ? TOUS_LES_STATUTS
            : ['published']

          return {
            showPausedMaterials: show,
            filters: {
              ...state.filters,
              statusesList: newStatusesList,
            },
          }
        }),

      // Filter Actions
      updateFilters: (newFilters) =>
        set((state) => ({
          filters: { ...state.filters, ...newFilters },
        })),

      resetFilters: () =>
        set({ filters: defaultFilters, showPausedMaterials: true }),

      // Pagination Actions
      setCurrentPage: (page) => set({ currentPage: page }),

      resetPagination: () => set({ currentPage: 1 }),

      // Combined Actions
      handlePageSizeChange: (size) =>
        set((_state) => ({
          pageSize: size,
          currentPage: 1, // Reset to first page when changing page size
        })),
    }),
    {
      name: 'my-materials-storage',
      // Nos Communs (lot B) : version 1 = tout afficher par défaut. Le réglage enregistré
      // avant (souvent l'ancien défaut « publiés seulement ») est remis une fois à ce défaut.
      // Nos Communs (17 décembre 2026) : version 2 = la liste par défaut, une fois pour tous.
      version: 2,
      migrate: (persisted, version) => {
        const etat = (persisted ?? {}) as Pick<
          MyMaterialsState,
          'pageSize' | 'viewMode' | 'showPausedMaterials' | 'filters'
        >
        if (version < 2) {
          etat.viewMode = ViewMode.List
        }
        if (version < 1) {
          return {
            ...etat,
            showPausedMaterials: true,
            filters: {
              ...defaultFilters,
              ...etat.filters,
              statusesList: TOUS_LES_STATUTS,
            },
          }
        }
        return etat
      },
      partialize: (state) => ({
        pageSize: state.pageSize,
        viewMode: state.viewMode,
        showPausedMaterials: state.showPausedMaterials,
        filters: state.filters,
      }),
    }
  )
)

// Convenience hooks for specific parts of the store
export const useMyMaterialsUI = () => {
  const store = useMyMaterialsStore()

  return {
    isImportModalOpen: store.isImportModalOpen,
    pageSize: store.pageSize,
    viewMode: store.viewMode,
    showPausedMaterials: store.showPausedMaterials,
    currentPage: store.currentPage,
    setIsImportModalOpen: store.setIsImportModalOpen,
    setPageSize: store.setPageSize,
    setViewMode: store.setViewMode,
    setShowPausedMaterials: store.setShowPausedMaterials,
    setCurrentPage: store.setCurrentPage,
    handlePageSizeChange: store.handlePageSizeChange,
  }
}

export const useMyMaterialsFilters = () => {
  const store = useMyMaterialsStore()

  return {
    filters: store.filters,
    showPausedMaterials: store.showPausedMaterials,
    updateFilters: store.updateFilters,
    resetFilters: store.resetFilters,
    setShowPausedMaterials: store.setShowPausedMaterials,
  }
}

export const useMyMaterialsPagination = () => {
  const store = useMyMaterialsStore()

  return {
    currentPage: store.currentPage,
    pageSize: store.pageSize,
    setCurrentPage: store.setCurrentPage,
    setPageSize: store.setPageSize,
    resetPagination: store.resetPagination,
    handlePageSizeChange: store.handlePageSizeChange,
  }
}

export type {
  MaterialStatus,
  MyMaterialFilters,
  MyMaterialsStore,
  MyMaterialsViewMode,
}
