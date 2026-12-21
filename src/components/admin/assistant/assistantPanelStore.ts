import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { ListSpec } from '../list/core/listSpec'
import type { AssistantStatus } from './assistantApi'

/**
 * Whether the assistant window is open and expanded to the full screen, per browser tab
 * (sessionStorage): a reload keeps it, a new tab starts closed. The element that opened it is
 * kept outside the persisted state, so that closing gives the focus back to it.
 */
interface AssistantPanelState {
  readonly open: boolean
  /** Bumped at each request to open, so that the panel moves the focus to its input. */
  readonly focusTick: number
  /** The floating window fills the screen instead of its 420 × 640 corner (wide screens). */
  readonly expanded: boolean
  openPanel: () => void
  closePanel: () => void
  toggleExpanded: () => void
}

let opener: HTMLElement | null = null

/** Reads storage defensively: a private window or blocked site data must not break the admin. */
const safeSessionStorage = createJSONStorage(() => {
  try {
    return window.sessionStorage
  } catch {
    return {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    }
  }
})

export const useAssistantPanelStore = create<AssistantPanelState>()(
  persist(
    (set, get) => ({
      open: false,
      focusTick: 0,
      expanded: false,
      openPanel: () => {
        if (!get().open && typeof document !== 'undefined') {
          const active = document.activeElement
          if (active instanceof HTMLElement && active !== document.body)
            opener = active
        }
        set((state) => ({ open: true, focusTick: state.focusTick + 1 }))
      },
      closePanel: () => set({ open: false }),
      toggleExpanded: () => set((state) => ({ expanded: !state.expanded })),
    }),
    {
      name: 'admin-assistant-panel',
      storage: safeSessionStorage,
      partialize: (state) => ({ open: state.open, expanded: state.expanded }),
      // Rehydrated by the panel host after mount: the server render is always closed, and a
      // first client render that differs from it would be a hydration mismatch.
      skipHydration: true,
    }
  )
)

/** The element focused when the panel opened, once: the caller restores focus to it. */
export function takeAssistantOpener(): HTMLElement | null {
  const element = opener
  opener = null
  return element && element.isConnected ? element : null
}

/**
 * What the list on screen tells the assistant: its entity, its canonical spec, the row
 * previewed, and how to show another spec (through the list's own URL codec). Published by the list page, read by the
 * panel; `null` when no admin list is on screen.
 */
export interface AssistantListContext {
  readonly spec: ListSpec
  readonly applySpec: (spec: ListSpec) => void
  /** The row previewed in the list, sent as the context of a question. */
  readonly peekId?: string | null
}

interface AssistantContextState {
  readonly context: AssistantListContext | null
  readonly status: AssistantStatus | null
  setContext: (context: AssistantListContext | null) => void
  setStatus: (status: AssistantStatus) => void
}

export const useAssistantContextStore = create<AssistantContextState>()(
  (set) => ({
    context: null,
    status: null,
    setContext: (context) => set({ context }),
    setStatus: (status) => set({ status }),
  })
)
