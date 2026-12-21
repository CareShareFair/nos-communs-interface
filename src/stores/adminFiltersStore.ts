import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

interface UsersFilterFormData {
  firstname?: string
  lastname?: string
  email?: string
  postalCode?: string
  fakeUser?: string
  circleSlug?: string
  dateRange?: {
    startDate?: Date | null
    endDate?: Date | null
  }
}

interface CommunitiesFilterFormData {
  name?: string
  slug?: string
  description?: string
  city?: string
  explicitLocationLabel?: string
  invitations_email?: string
  indexable?: string
  /** '' | 'yes' | 'no' — maps to GraphQL demo filter */
  isDemo?: string
}

interface PlansFilterFormData {}

interface SubscriptionsFilterFormData {
  status?: string
  networkId?: string
}

interface CategoriesFilterFormData {
  name?: string
  slug?: string
}

export type AllFiltersData =
  | UsersFilterFormData
  | CommunitiesFilterFormData
  | PlansFilterFormData
  | SubscriptionsFilterFormData
  | CategoriesFilterFormData

interface FilterSection<T> {
  filters: T
  activeFiltersCount: number
  isFiltersOpen: boolean
}

interface AdminFiltersState {
  users: FilterSection<UsersFilterFormData>
  communities: FilterSection<CommunitiesFilterFormData>
  plans: FilterSection<PlansFilterFormData>
  subscriptions: FilterSection<SubscriptionsFilterFormData>
  categories: FilterSection<CategoriesFilterFormData>
}

interface AdminFiltersActions {
  setUserFilter: <K extends keyof UsersFilterFormData>(
    key: K,
    value: UsersFilterFormData[K]
  ) => void
  updateUserFilters: (filters: Partial<UsersFilterFormData>) => void
  resetUserFilters: () => void
  setUserFiltersOpen: (isOpen: boolean) => void
  toggleUserFilters: () => void

  setCommunityFilter: <K extends keyof CommunitiesFilterFormData>(
    key: K,
    value: CommunitiesFilterFormData[K]
  ) => void
  updateCommunityFilters: (filters: Partial<CommunitiesFilterFormData>) => void
  resetCommunityFilters: () => void
  setCommunityFiltersOpen: (isOpen: boolean) => void
  toggleCommunityFilters: () => void

  setPlanFilter: <K extends keyof PlansFilterFormData>(
    key: K,
    value: PlansFilterFormData[K]
  ) => void
  updatePlanFilters: (filters: Partial<PlansFilterFormData>) => void
  resetPlanFilters: () => void
  setPlanFiltersOpen: (isOpen: boolean) => void
  togglePlanFilters: () => void

  setSubscriptionFilter: <K extends keyof SubscriptionsFilterFormData>(
    key: K,
    value: SubscriptionsFilterFormData[K]
  ) => void
  updateSubscriptionFilters: (
    filters: Partial<SubscriptionsFilterFormData>
  ) => void
  resetSubscriptionFilters: () => void
  setSubscriptionFiltersOpen: (isOpen: boolean) => void
  toggleSubscriptionFilters: () => void

  setCategoryFilter: <K extends keyof CategoriesFilterFormData>(
    key: K,
    value: CategoriesFilterFormData[K]
  ) => void
  updateCategoryFilters: (filters: Partial<CategoriesFilterFormData>) => void
  resetCategoryFilters: () => void
  setCategoryFiltersOpen: (isOpen: boolean) => void
  toggleCategoryFilters: () => void
}

type AdminFiltersStore = AdminFiltersState & AdminFiltersActions

const calculateActiveFilters = <T extends Record<string, any>>(
  filters: T
): number => {
  let count = 0

  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      if (key === 'dateRange' && typeof value === 'object') {
        if (value.startDate || value.endDate) {
          count++
        }
      } else if (Array.isArray(value) && value.length > 0) {
        count++
      } else if (typeof value === 'string' && value.trim() !== '') {
        count++
      } else if (typeof value === 'number' && value !== 0) {
        count++
      } else if (typeof value === 'boolean' && value === true) {
        count++
      }
    }
  })

  return count
}

// JSON persistence turns the date range filters into ISO strings: revive them
// on rehydration so consumers keep receiving the Date objects the types promise.
const DATE_FILTER_KEYS = new Set(['startDate', 'endDate'])

const reviveDateFilters = (key: string, value: unknown): unknown => {
  if (!DATE_FILTER_KEYS.has(key) || typeof value !== 'string') return value
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

const defaultUsersFilters: UsersFilterFormData = {
  firstname: '',
  lastname: '',
  email: '',
  postalCode: '',
  fakeUser: '',
  circleSlug: '',
  dateRange: { startDate: null, endDate: null },
}

const defaultCommunitiesFilters: CommunitiesFilterFormData = {
  name: '',
  slug: '',
  description: '',
  city: '',
  explicitLocationLabel: '',
  invitations_email: '',
  indexable: '',
  isDemo: '',
}

const defaultPlansFilters: PlansFilterFormData = {}
const defaultSubscriptionsFilters: SubscriptionsFilterFormData = {
  status: '',
  networkId: '',
}

const defaultCategoriesFilters: CategoriesFilterFormData = {
  name: '',
  slug: '',
}

const useAdminFiltersStore = create<AdminFiltersStore>()(
  persist(
    (set, get) => ({
      users: {
        filters: defaultUsersFilters,
        activeFiltersCount: 0,
        isFiltersOpen: false,
      },
      communities: {
        filters: defaultCommunitiesFilters,
        activeFiltersCount: 0,
        isFiltersOpen: false,
      },
      plans: {
        filters: defaultPlansFilters,
        activeFiltersCount: 0,
        isFiltersOpen: false,
      },
      subscriptions: {
        filters: defaultSubscriptionsFilters,
        activeFiltersCount: 0,
        isFiltersOpen: false,
      },
      categories: {
        filters: defaultCategoriesFilters,
        activeFiltersCount: 0,
        isFiltersOpen: false,
      },

      setUserFilter: (key, value) =>
        set((state) => {
          const newFilters = { ...state.users.filters, [key]: value }
          return {
            users: {
              ...state.users,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      updateUserFilters: (filters) =>
        set((state) => {
          const newFilters = { ...state.users.filters, ...filters }
          return {
            users: {
              ...state.users,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      resetUserFilters: () =>
        set((state) => ({
          users: {
            ...state.users,
            filters: defaultUsersFilters,
            activeFiltersCount: 0,
          },
        })),

      setUserFiltersOpen: (isOpen) =>
        set((state) => ({
          users: { ...state.users, isFiltersOpen: isOpen },
        })),

      toggleUserFilters: () =>
        set((state) => ({
          users: { ...state.users, isFiltersOpen: !state.users.isFiltersOpen },
        })),

      setCommunityFilter: (key, value) =>
        set((state) => {
          const newFilters = { ...state.communities.filters, [key]: value }
          return {
            communities: {
              ...state.communities,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      updateCommunityFilters: (filters) =>
        set((state) => {
          const newFilters = { ...state.communities.filters, ...filters }
          return {
            communities: {
              ...state.communities,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      resetCommunityFilters: () =>
        set((state) => ({
          communities: {
            ...state.communities,
            filters: defaultCommunitiesFilters,
            activeFiltersCount: 0,
          },
        })),

      setCommunityFiltersOpen: (isOpen) =>
        set((state) => ({
          communities: { ...state.communities, isFiltersOpen: isOpen },
        })),

      toggleCommunityFilters: () =>
        set((state) => ({
          communities: {
            ...state.communities,
            isFiltersOpen: !state.communities.isFiltersOpen,
          },
        })),

      setPlanFilter: (key, value) =>
        set((state) => {
          const newFilters = { ...state.plans.filters, [key]: value }
          return {
            plans: {
              ...state.plans,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      updatePlanFilters: (filters) =>
        set((state) => {
          const newFilters = { ...state.plans.filters, ...filters }
          return {
            plans: {
              ...state.plans,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      resetPlanFilters: () =>
        set((state) => ({
          plans: {
            ...state.plans,
            filters: defaultPlansFilters,
            activeFiltersCount: 0,
          },
        })),

      setPlanFiltersOpen: (isOpen) =>
        set((state) => ({
          plans: { ...state.plans, isFiltersOpen: isOpen },
        })),

      togglePlanFilters: () =>
        set((state) => ({
          plans: {
            ...state.plans,
            isFiltersOpen: !state.plans.isFiltersOpen,
          },
        })),

      setSubscriptionFilter: (key, value) =>
        set((state) => {
          const newFilters = { ...state.subscriptions.filters, [key]: value }
          return {
            subscriptions: {
              ...state.subscriptions,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      updateSubscriptionFilters: (filters) =>
        set((state) => {
          const newFilters = { ...state.subscriptions.filters, ...filters }
          return {
            subscriptions: {
              ...state.subscriptions,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      resetSubscriptionFilters: () =>
        set((state) => ({
          subscriptions: {
            ...state.subscriptions,
            filters: defaultSubscriptionsFilters,
            activeFiltersCount: 0,
          },
        })),

      setSubscriptionFiltersOpen: (isOpen) =>
        set((state) => ({
          subscriptions: { ...state.subscriptions, isFiltersOpen: isOpen },
        })),

      toggleSubscriptionFilters: () =>
        set((state) => ({
          subscriptions: {
            ...state.subscriptions,
            isFiltersOpen: !state.subscriptions.isFiltersOpen,
          },
        })),

      setCategoryFilter: (key, value) =>
        set((state) => {
          const newFilters = { ...state.categories.filters, [key]: value }
          return {
            categories: {
              ...state.categories,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      updateCategoryFilters: (filters) =>
        set((state) => {
          const newFilters = { ...state.categories.filters, ...filters }
          return {
            categories: {
              ...state.categories,
              filters: newFilters,
              activeFiltersCount: calculateActiveFilters(newFilters),
            },
          }
        }),

      resetCategoryFilters: () =>
        set((state) => ({
          categories: {
            ...state.categories,
            filters: defaultCategoriesFilters,
            activeFiltersCount: 0,
          },
        })),

      setCategoryFiltersOpen: (isOpen) =>
        set((state) => ({
          categories: { ...state.categories, isFiltersOpen: isOpen },
        })),

      toggleCategoryFilters: () =>
        set((state) => ({
          categories: {
            ...state.categories,
            isFiltersOpen: !state.categories.isFiltersOpen,
          },
        })),
    }),
    {
      name: 'admin-filters-storage',
      // v1: the materials list moved to the list engine (its state lives in the URL), so the
      // former materials filters are dropped from what was stored.
      version: 1,
      migrate: (persisted, version) => {
        if (version < 1 && persisted && typeof persisted === 'object') {
          const rest: Record<string, unknown> = { ...persisted }
          delete rest.materials
          return rest as never
        }
        return persisted as never
      },
      storage: createJSONStorage(() => localStorage, {
        reviver: reviveDateFilters,
      }),
      partialize: (state) => ({
        users: { filters: state.users.filters },
        categories: { filters: state.categories.filters },
        communities: { filters: state.communities.filters },
        plans: { filters: state.plans.filters },
        subscriptions: { filters: state.subscriptions.filters },
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.users.activeFiltersCount = calculateActiveFilters(
            state.users.filters
          )
          state.communities.activeFiltersCount = calculateActiveFilters(
            state.communities.filters
          )
          state.plans.activeFiltersCount = calculateActiveFilters(
            state.plans.filters
          )
          state.subscriptions.activeFiltersCount = calculateActiveFilters(
            state.subscriptions.filters
          )
          state.categories.activeFiltersCount = calculateActiveFilters(
            state.categories.filters
          )
        }
      },
    }
  )
)

export const useAdminUserFiltersManager = () => {
  const store = useAdminFiltersStore()

  return {
    filters: store.users.filters,
    activeFiltersCount: store.users.activeFiltersCount,
    setFilter: store.setUserFilter,
    updateFilters: store.updateUserFilters,
    resetFilters: store.resetUserFilters,
  }
}

export const useAdminUserFiltersState = () => {
  const users = useAdminFiltersStore((state) => state.users)

  const hasActiveFilters = useMemo(
    () => users.activeFiltersCount > 0,
    [users.activeFiltersCount]
  )

  const isEmpty = useMemo(
    () => users.activeFiltersCount === 0,
    [users.activeFiltersCount]
  )

  return {
    filters: users.filters,
    activeFiltersCount: users.activeFiltersCount,
    isFiltersOpen: users.isFiltersOpen,
    hasActiveFilters,
    isEmpty,
  }
}

export const useAdminUserFiltersActions = () => {
  const store = useAdminFiltersStore()

  return {
    setFilter: store.setUserFilter,
    updateFilters: store.updateUserFilters,
    resetFilters: store.resetUserFilters,
    setFiltersOpen: store.setUserFiltersOpen,
    toggleFilters: store.toggleUserFilters,
  }
}

export const useAdminCategoryFiltersManager = () => {
  const store = useAdminFiltersStore()

  return {
    filters: store.categories.filters,
    activeFiltersCount: store.categories.activeFiltersCount,
    setFilter: store.setCategoryFilter,
    updateFilters: store.updateCategoryFilters,
    resetFilters: store.resetCategoryFilters,
  }
}

export const useAdminCategoryFiltersState = () => {
  const categories = useAdminFiltersStore((state) => state.categories)

  const hasActiveFilters = useMemo(
    () => categories.activeFiltersCount > 0,
    [categories.activeFiltersCount]
  )

  const isEmpty = useMemo(
    () => categories.activeFiltersCount === 0,
    [categories.activeFiltersCount]
  )

  return {
    filters: categories.filters,
    activeFiltersCount: categories.activeFiltersCount,
    isFiltersOpen: categories.isFiltersOpen,
    hasActiveFilters,
    isEmpty,
  }
}

export const useAdminCategoryFiltersActions = () => {
  const store = useAdminFiltersStore()

  return {
    setFilter: store.setCategoryFilter,
    updateFilters: store.updateCategoryFilters,
    resetFilters: store.resetCategoryFilters,
    setFiltersOpen: store.setCategoryFiltersOpen,
    toggleFilters: store.toggleCategoryFilters,
  }
}

export const useAdminCommunityFiltersManager = () => {
  const store = useAdminFiltersStore()

  return {
    filters: store.communities.filters,
    activeFiltersCount: store.communities.activeFiltersCount,
    setFilter: store.setCommunityFilter,
    updateFilters: store.updateCommunityFilters,
    resetFilters: store.resetCommunityFilters,
  }
}

export const useAdminCommunityFiltersState = () => {
  const communities = useAdminFiltersStore((state) => state.communities)

  const hasActiveFilters = useMemo(
    () => communities.activeFiltersCount > 0,
    [communities.activeFiltersCount]
  )

  const isEmpty = useMemo(
    () => communities.activeFiltersCount === 0,
    [communities.activeFiltersCount]
  )

  return {
    filters: communities.filters,
    activeFiltersCount: communities.activeFiltersCount,
    isFiltersOpen: communities.isFiltersOpen,
    hasActiveFilters,
    isEmpty,
  }
}

export const useAdminCommunityFiltersActions = () => {
  const store = useAdminFiltersStore()

  return {
    setFilter: store.setCommunityFilter,
    updateFilters: store.updateCommunityFilters,
    resetFilters: store.resetCommunityFilters,
    setFiltersOpen: store.setCommunityFiltersOpen,
    toggleFilters: store.toggleCommunityFilters,
  }
}

export const useAdminPlanFiltersManager = () => {
  const store = useAdminFiltersStore()

  return {
    filters: store.plans.filters,
    activeFiltersCount: store.plans.activeFiltersCount,
    resetFilters: store.resetPlanFilters,
  }
}

export const useAdminPlanFiltersState = () => {
  const plans = useAdminFiltersStore((state) => state.plans)

  const hasActiveFilters = useMemo(
    () => plans.activeFiltersCount > 0,
    [plans.activeFiltersCount]
  )

  const isEmpty = useMemo(
    () => plans.activeFiltersCount === 0,
    [plans.activeFiltersCount]
  )

  return {
    filters: plans.filters,
    activeFiltersCount: plans.activeFiltersCount,
    isFiltersOpen: plans.isFiltersOpen,
    hasActiveFilters,
    isEmpty,
  }
}

export const useAdminPlanFiltersActions = () => {
  const store = useAdminFiltersStore()

  return {
    resetFilters: store.resetPlanFilters,
    setFiltersOpen: store.setPlanFiltersOpen,
    toggleFilters: store.togglePlanFilters,
  }
}

export const useAdminSubscriptionFiltersManager = () => {
  const store = useAdminFiltersStore()

  return {
    filters: store.subscriptions.filters,
    activeFiltersCount: store.subscriptions.activeFiltersCount,
    setFilter: store.setSubscriptionFilter,
    updateFilters: store.updateSubscriptionFilters,
    resetFilters: store.resetSubscriptionFilters,
  }
}

export const useAdminSubscriptionFiltersState = () => {
  const subscriptions = useAdminFiltersStore((state) => state.subscriptions)

  const hasActiveFilters = useMemo(
    () => subscriptions.activeFiltersCount > 0,
    [subscriptions.activeFiltersCount]
  )

  const isEmpty = useMemo(
    () => subscriptions.activeFiltersCount === 0,
    [subscriptions.activeFiltersCount]
  )

  return {
    filters: subscriptions.filters,
    activeFiltersCount: subscriptions.activeFiltersCount,
    isFiltersOpen: subscriptions.isFiltersOpen,
    hasActiveFilters,
    isEmpty,
  }
}

export const useAdminSubscriptionFiltersActions = () => {
  const store = useAdminFiltersStore()

  return {
    setFilter: store.setSubscriptionFilter,
    updateFilters: store.updateSubscriptionFilters,
    resetFilters: store.resetSubscriptionFilters,
    setFiltersOpen: store.setSubscriptionFiltersOpen,
    toggleFilters: store.toggleSubscriptionFilters,
  }
}

export { useAdminFiltersStore }

export type {
  AdminFiltersStore,
  CommunitiesFilterFormData,
  PlansFilterFormData,
  SubscriptionsFilterFormData,
  UsersFilterFormData,
}
