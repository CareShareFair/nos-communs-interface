import { useEffect, useRef } from 'react'

import type { ListSpec } from '../list/core/listSpec'
import type { ListUrlActions } from '../list/useListUrlState'
import {
  type AssistantListContext,
  useAssistantContextStore,
} from './assistantPanelStore'

/**
 * Tells the assistant which list is on screen. One line in a list page:
 *
 * ```ts
 * useAssistantListContext(state.spec, actions.setSpec, state.peek)
 * ```
 *
 * A spec the assistant applies goes through `setSpec` as a new history entry, so the URL is
 * built by the list's codec (never by the server) and Back returns to the previous list.
 */
export function useAssistantListContext(
  spec: ListSpec,
  setSpec: ListUrlActions['setSpec'],
  peekId: string | null = null
): void {
  const setContext = useAssistantContextStore((state) => state.setContext)
  const setSpecRef = useRef(setSpec)
  useEffect(() => {
    setSpecRef.current = setSpec
  })

  useEffect(() => {
    const context: AssistantListContext = {
      spec,
      peekId,
      applySpec: (next) => setSpecRef.current(next, { history: 'push' }),
    }
    setContext(context)
    return () => {
      // Only clear what this page published: the next page may already have set its own.
      if (useAssistantContextStore.getState().context === context)
        setContext(null)
    }
  }, [spec, peekId, setContext])
}
