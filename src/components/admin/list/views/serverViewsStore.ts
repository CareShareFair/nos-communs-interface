import { create } from 'zustand'

import type { ListEntity } from '../core/listSpec'
import type { ServerSavedView } from './savedViewsApi'

/**
 * The views saved on the server, in memory only: the server is the truth, read again when a
 * list opens. Kept in a store so that the tabs and the command palette share one read. Purged on
 * logout with the local views.
 */

export type ServerViewsStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface ServerViewsState {
  readonly views: Partial<Record<ListEntity, readonly ServerSavedView[]>>
  readonly status: Partial<Record<ListEntity, ServerViewsStatus>>
  /** When each entity was last read (ms), to read again a list opened later. */
  readonly loadedAt: Partial<Record<ListEntity, number>>
}

export interface ServerViewsActions {
  setStatus: (entity: ListEntity, status: ServerViewsStatus) => void
  setViews: (entity: ListEntity, views: readonly ServerSavedView[]) => void
  /** Adds a view, or replaces the one with its id, then sorts like the server. */
  upsertView: (view: ServerSavedView) => void
  dropView: (entity: ListEntity, id: string) => void
}

/** The server's order: pinned first, then by position, then the oldest first. */
export function sortServerViews(
  views: readonly ServerSavedView[]
): ServerSavedView[] {
  return [...views].sort(
    (a, b) =>
      Number(b.pinned) - Number(a.pinned) ||
      a.position - b.position ||
      a.createdAt.localeCompare(b.createdAt)
  )
}

const EMPTY: ServerViewsState = { views: {}, status: {}, loadedAt: {} }

export const useServerViewsStore = create<
  ServerViewsState & ServerViewsActions
>()((set) => ({
  ...EMPTY,
  setStatus: (entity, status) =>
    set((state) => ({ status: { ...state.status, [entity]: status } })),
  setViews: (entity, views) =>
    set((state) => ({
      views: { ...state.views, [entity]: sortServerViews(views) },
      status: { ...state.status, [entity]: 'ready' },
      loadedAt: { ...state.loadedAt, [entity]: Date.now() },
    })),
  upsertView: (view) =>
    set((state) => {
      const current = state.views[view.entity] ?? []
      const others = current.filter(({ id }) => id !== view.id)
      return {
        views: {
          ...state.views,
          [view.entity]: sortServerViews([...others, view]),
        },
      }
    }),
  dropView: (entity, id) =>
    set((state) => ({
      views: {
        ...state.views,
        [entity]: (state.views[entity] ?? []).filter((view) => view.id !== id),
      },
    })),
}))

export function purgeServerViews(): void {
  useServerViewsStore.setState(EMPTY)
}
