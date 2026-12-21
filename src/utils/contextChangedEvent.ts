export const CONTEXT_CHANGED_EVENT = 'contextChanged'

/**
 * Source of the event emitted once a switch succeeded: `useSwitchContext` then clears the store
 * and refetches every active query itself, so listeners need not refetch theirs.
 */
export const CONTEXT_SWITCH_SUCCESS_SOURCE = 'useSwitchContext:success'

export const emitContextChanged = (source: string) => {
  if (typeof window === 'undefined') {
    return
  }
  window.dispatchEvent(
    new CustomEvent(CONTEXT_CHANGED_EVENT, {
      detail: { source, at: Date.now() },
    })
  )
}
