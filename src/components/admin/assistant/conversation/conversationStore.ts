import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
  type ConversationAction,
  conversationReducer,
  type ConversationState,
  EMPTY_CONVERSATION,
} from './conversationReducer'

/**
 * The conversation outlives the panel (closing it does not stop an answer) and a reload of the
 * tab (sessionStorage keeps the thread and its finished messages, never a running turn).
 */
interface ConversationStore {
  readonly conversation: ConversationState
  /**
   * The back has no turns endpoint (404): the panel uses the 3a one-sentence filter instead,
   * until the page is reloaded.
   */
  readonly turnsMissing: boolean
  dispatch: (action: ConversationAction) => void
  setTurnsMissing: (missing: boolean) => void
}

const safeSessionStorage = createJSONStorage(() => {
  try {
    return window.sessionStorage
  } catch {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} }
  }
})

export const useConversationStore = create<ConversationStore>()(
  persist(
    (set) => ({
      conversation: EMPTY_CONVERSATION,
      turnsMissing: false,
      dispatch: (action) =>
        set((store) => ({
          conversation: conversationReducer(store.conversation, action),
        })),
      setTurnsMissing: (turnsMissing) => set({ turnsMissing }),
    }),
    {
      name: 'admin-assistant-conversation',
      storage: safeSessionStorage,
      // A turn cut by the reload reads as interrupted, not as still running.
      partialize: (store) => ({
        conversation: conversationReducer(store.conversation, {
          type: 'ended',
        }),
      }),
      skipHydration: true,
    }
  )
)

let controller: AbortController | null = null

/** The fetch of the running turn, aborted by « Arrêter » or a new conversation. */
export const turnController = {
  start(): AbortController {
    controller?.abort()
    controller = new AbortController()
    return controller
  },
  abort(): void {
    controller?.abort()
    controller = null
  },
  release(owner: AbortController): void {
    if (controller === owner) controller = null
  },
}
