import Cookies from 'js-cookie'
import { create } from 'zustand'
import { createJSONStorage, persist, StateStorage } from 'zustand/middleware'

const SIDEBAR_COOKIE_NAME = 'sidebar-state'
const COOKIE_EXPIRY_DAYS = 365

// Custom storage using js-cookie for persistence
const cookieStorage: StateStorage = {
  getItem: (name: string) => {
    const value = Cookies.get(name)
    return value ?? null
  },
  setItem: (name: string, value: string) => {
    Cookies.set(name, value, {
      expires: COOKIE_EXPIRY_DAYS,
      sameSite: 'lax',
    })
  },
  removeItem: (name: string) => {
    Cookies.remove(name)
  },
}

interface SidebarState {
  // State
  isCollapsed: boolean // false = pinned open and taking space, true = narrow rail that peeks on hover
}

interface SidebarActions {
  // Actions
  setCollapsed: (collapsed: boolean) => void
  toggle: () => void
  collapse: () => void
  expand: () => void
}

type SidebarStore = SidebarState & SidebarActions

export const useSidebarStore = create<SidebarStore>()(
  persist(
    (set) => ({
      // Initial State - expanded by default
      isCollapsed: false,

      // Actions
      setCollapsed: (collapsed) => set({ isCollapsed: collapsed }),

      toggle: () =>
        set((state) => ({
          isCollapsed: !state.isCollapsed,
        })),

      collapse: () => set({ isCollapsed: true }),
      expand: () => set({ isCollapsed: false }),
    }),
    {
      name: SIDEBAR_COOKIE_NAME,
      storage: createJSONStorage(() => cookieStorage),
      version: 1,
      // v0 stored `isCollapsed` and `isPinned`; an unpinned sidebar behaved as a collapsed one.
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as {
          isCollapsed?: boolean
          isPinned?: boolean
        }
        if (version === 0) {
          return {
            isCollapsed: Boolean(state.isCollapsed) || state.isPinned === false,
          }
        }
        return { isCollapsed: Boolean(state.isCollapsed) }
      },
      partialize: (state) => ({
        isCollapsed: state.isCollapsed,
      }),
    }
  )
)

// Convenience hooks for specific use cases
export const useSidebarState = () => {
  const store = useSidebarStore()

  return {
    isCollapsed: store.isCollapsed,
    // Derived states
    isExpanded: !store.isCollapsed,
  }
}

export const useSidebarActions = () => {
  const store = useSidebarStore()

  return {
    setCollapsed: store.setCollapsed,
    toggle: store.toggle,
    collapse: store.collapse,
    expand: store.expand,
  }
}

export type { SidebarActions, SidebarState, SidebarStore }
