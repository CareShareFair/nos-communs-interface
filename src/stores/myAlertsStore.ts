import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { ViewMode } from '@/hooks/useViewMode'

type MyAlertsViewMode = ViewMode.List | ViewMode.Table | ViewMode.Card

interface MyAlertsState {
  // UI States
  pageSize: number
  viewMode: MyAlertsViewMode
}

interface MyAlertsActions {
  // UI Actions
  setPageSize: (size: number) => void
  setViewMode: (mode: MyAlertsViewMode) => void

  // Combined Actions
  handlePageSizeChange: (size: number) => void
}

type MyAlertsStore = MyAlertsState & MyAlertsActions

const DEFAULT_PAGE_SIZE = 9

export const useMyAlertsStore = create<MyAlertsStore>()(
  persist(
    (set) => ({
      // Initial State
      pageSize: DEFAULT_PAGE_SIZE,
      // Nos Communs (17 décembre 2026) : la liste par défaut.
      viewMode: ViewMode.List,

      // UI Actions
      setPageSize: (size) => set({ pageSize: size }),

      setViewMode: (mode) => set({ viewMode: mode }),

      // Combined Actions
      handlePageSizeChange: (size) =>
        set((_state) => ({
          pageSize: size,
        })),
    }),
    {
      name: 'my-alerts-storage',
      // Nos Communs (17 décembre 2026) : le réglage enregistré avant passe une fois en liste.
      version: 1,
      migrate: (persisted, version) =>
        (version < 1
          ? { ...(persisted as object), viewMode: ViewMode.List }
          : persisted) as MyAlertsStore,
      partialize: (state) => ({
        pageSize: state.pageSize,
        viewMode: state.viewMode,
      }),
    }
  )
)

// Convenience hooks for specific parts of the store
export const useMyAlertsUI = () => {
  const store = useMyAlertsStore()

  return {
    pageSize: store.pageSize,
    viewMode: store.viewMode,
    setPageSize: store.setPageSize,
    setViewMode: store.setViewMode,
    handlePageSizeChange: store.handlePageSizeChange,
  }
}

export type { MyAlertsStore, MyAlertsViewMode }
