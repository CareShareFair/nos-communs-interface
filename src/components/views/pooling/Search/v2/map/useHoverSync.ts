import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
} from 'react'

/**
 * The result pointed at (hovered or focused) on either side of the map view: its row or one of
 * its pins. A tiny external store rather than React state: a change re-renders only the rows
 * whose "pointed at" flag flips (`useIsHovered`), and the map applies it to its markers without
 * rendering at all (`subscribe`).
 */

/** Where the pointing comes from: a row of the list, or a pin of the map. */
export type HoverSource = 'list' | 'map'

export type HoverState = { slug: string | null; source: HoverSource | null }

export type HoverStore = {
  get: () => HoverState
  /** `slug` is pointed at from `source`. */
  enter: (slug: string, source: HoverSource) => void
  /**
   * `slug` is no longer pointed at (ignored when another result took over meanwhile, or when
   * `source` is given and the pointing came from the other side).
   */
  leave: (slug: string, source?: HoverSource) => void
  subscribe: (listener: () => void) => () => void
}

const NOTHING: HoverState = { slug: null, source: null }

export const createHoverStore = (): HoverStore => {
  let state = NOTHING
  const listeners = new Set<() => void>()
  const set = (next: HoverState) => {
    if (next.slug === state.slug && next.source === state.source) {
      return
    }
    state = next
    listeners.forEach((listener) => listener())
  }

  return {
    get: () => state,
    enter: (slug, source) => set({ slug, source }),
    leave: (slug, source) => {
      if (state.slug === slug && (!source || state.source === source)) {
        set(NOTHING)
      }
    },
    subscribe: (listener) => {
      listeners.add(listener)

      return () => {
        listeners.delete(listener)
      }
    },
  }
}

/** The page's store; outside a search page (a row shown elsewhere) there is none. */
export const HoverSyncContext = createContext<HoverStore | null>(null)

const noSubscription = () => () => {}

export type HoverSync = {
  store: HoverStore | null
  /** Handlers of a row: pointer and keyboard focus both point at the result. */
  rowHandlers: (slug: string) => {
    onMouseEnter: () => void
    onMouseLeave: () => void
    onFocus: () => void
    onBlur: () => void
  }
}

/** The page's hover store, and the handlers that feed it from a row. */
export const useHoverSync = (): HoverSync => {
  const store = useContext(HoverSyncContext)
  const rowHandlers = useCallback(
    (slug: string) => ({
      onMouseEnter: () => store?.enter(slug, 'list'),
      onMouseLeave: () => store?.leave(slug),
      onFocus: () => store?.enter(slug, 'list'),
      onBlur: () => store?.leave(slug),
    }),
    [store]
  )

  return useMemo(() => ({ store, rowHandlers }), [store, rowHandlers])
}

/**
 * Whether `slug` is pointed at from the map (its pin hovered or focused): its row stands out.
 * Only the rows whose answer changes re-render.
 */
export const useIsPointedFromMap = (slug: string): boolean => {
  const store = useContext(HoverSyncContext)

  return useSyncExternalStore(
    store?.subscribe ?? noSubscription,
    () => {
      const state = store?.get()

      return state?.slug === slug && state.source === 'map'
    },
    () => false
  )
}
