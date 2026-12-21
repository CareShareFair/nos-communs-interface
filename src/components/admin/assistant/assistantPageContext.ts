import { useEffect } from 'react'
import { create } from 'zustand'

/** The admin records a detail or edit page can tell the assistant about. */
export type AssistantPageKind =
  'network' | 'community' | 'user' | 'material' | 'booking'

/**
 * The record on screen: its kind and id are sent with each question, its label is only shown in
 * the composer (never sent). `null` on a page that shows no single record.
 */
export interface AssistantPageContext {
  readonly kind: AssistantPageKind
  readonly id: string
  readonly label: string
}

interface AssistantPageContextState {
  readonly page: AssistantPageContext | null
  setPage: (page: AssistantPageContext | null) => void
}

export const useAssistantPageContextStore = create<AssistantPageContextState>()(
  (set) => ({
    page: null,
    setPage: (page) => set({ page }),
  })
)

/**
 * Tells the assistant which record the page shows. One line in a detail or edit page, before
 * any early return; nothing is published while the record is loading (`id` empty). The server
 * reads a uuid only: pass `_Id` (GraphQL's `id` is an IRI, often built on the slug); an id that
 * is not a uuid, nor an IRI ending with one, is not sent:
 *
 * ```ts
 * useAssistantPageContext({ kind: 'network', id: network?._Id, label: network?.name })
 * ```
 */
export function useAssistantPageContext({
  kind,
  id,
  label,
}: {
  kind: AssistantPageKind
  id: string | null | undefined
  label: string | null | undefined
}): void {
  const setPage = useAssistantPageContextStore((state) => state.setPage)

  useEffect(() => {
    if (!id) return
    const page: AssistantPageContext = { kind, id, label: label || id }
    setPage(page)
    return () => {
      // Only clear what this page published: the next page may already have set its own.
      if (useAssistantPageContextStore.getState().page === page) setPage(null)
    }
  }, [kind, id, label, setPage])
}
