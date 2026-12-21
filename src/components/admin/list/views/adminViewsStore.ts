import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { LIST_ENTITIES, type ListEntity, type ListSpec } from '../core/listSpec'
import {
  cleanViewName,
  newViewId,
  readSavedView,
  type SavedView,
  storedSpec,
} from './savedViews'
import { purgeServerViews } from './serverViewsStore'

/**
 * Personal saved views, in this browser only (product decision: local first, shared by link;
 * server views come later). Specs may hold fragments of names or e-mails typed in a search,
 * so the store is purged on logout (`purgeAdminViews`, called by the auth provider).
 *
 * The array order of an entity is the order of its tabs.
 */

export const ADMIN_VIEWS_STORAGE_KEY = 'admin-views'
export const ADMIN_VIEWS_VERSION = 1

export interface AdminViewsState {
  readonly views: Partial<Record<ListEntity, readonly SavedView[]>>
}

export interface AdminViewsActions {
  createView: (entity: ListEntity, name: string, spec: ListSpec) => SavedView
  updateViewSpec: (entity: ListEntity, id: string, spec: ListSpec) => void
  renameView: (entity: ListEntity, id: string, name: string) => void
  deleteView: (entity: ListEntity, id: string) => void
  /** Moves a view one place to the left (-1) or to the right (1) among its entity's views. */
  moveView: (entity: ListEntity, id: string, delta: -1 | 1) => void
}

const EMPTY: AdminViewsState = { views: {} }

/**
 * The persisted state, trusted only once every view has been read back: anything malformed,
 * of another entity or with a spec that does not parse completely is dropped.
 */
export function sanitizeAdminViews(input: unknown): AdminViewsState {
  if (!input || typeof input !== 'object') return EMPTY
  const raw = (input as { views?: unknown }).views
  if (!raw || typeof raw !== 'object') return EMPTY
  const views: Partial<Record<ListEntity, SavedView[]>> = {}
  for (const entity of LIST_ENTITIES) {
    const list = (raw as Record<string, unknown>)[entity]
    if (!Array.isArray(list)) continue
    const seen = new Set<string>()
    const kept = list
      .map((item) => readSavedView(item, entity))
      .filter((view): view is SavedView => {
        if (!view || seen.has(view.id)) return false
        seen.add(view.id)
        return true
      })
    if (kept.length > 0) views[entity] = kept
  }
  return { views }
}

/**
 * Version 1 is the first shape. A state written before it (or without a version) is not
 * guessed at: it is dropped. Later versions add their steps here.
 */
export function migrateAdminViews(
  persisted: unknown,
  version: number
): AdminViewsState {
  if (version < 1) return EMPTY
  return sanitizeAdminViews(persisted)
}

const now = () => new Date().toISOString()

export const useAdminViewsStore = create<AdminViewsState & AdminViewsActions>()(
  persist(
    (set, get) => {
      const edit = (
        entity: ListEntity,
        change: (views: readonly SavedView[]) => readonly SavedView[]
      ) =>
        set((state) => ({
          views: {
            ...state.views,
            [entity]: change(state.views[entity] ?? []),
          },
        }))

      return {
        ...EMPTY,

        createView: (entity, name, spec) => {
          const taken = new Set((get().views[entity] ?? []).map(({ id }) => id))
          let id = newViewId()
          while (taken.has(id)) id = newViewId()
          const at = now()
          const view: SavedView = {
            id,
            entity,
            name: cleanViewName(name),
            spec: storedSpec(spec),
            createdAt: at,
            updatedAt: at,
          }
          edit(entity, (views) => [...views, view])
          return view
        },

        updateViewSpec: (entity, id, spec) =>
          edit(entity, (views) =>
            views.map((view) =>
              view.id === id
                ? { ...view, spec: storedSpec(spec), updatedAt: now() }
                : view
            )
          ),

        renameView: (entity, id, name) =>
          edit(entity, (views) =>
            views.map((view) =>
              view.id === id
                ? { ...view, name: cleanViewName(name), updatedAt: now() }
                : view
            )
          ),

        deleteView: (entity, id) =>
          edit(entity, (views) => views.filter((view) => view.id !== id)),

        moveView: (entity, id, delta) =>
          edit(entity, (views) => {
            const from = views.findIndex((view) => view.id === id)
            const to = from + delta
            if (from < 0 || to < 0 || to >= views.length) return views
            const next = [...views]
            const [moved] = next.splice(from, 1)
            next.splice(to, 0, moved)
            return next
          }),
      }
    },
    {
      name: ADMIN_VIEWS_STORAGE_KEY,
      version: ADMIN_VIEWS_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): AdminViewsState => ({ views: state.views }),
      migrate: (persisted, version) =>
        migrateAdminViews(persisted, version) as AdminViewsState &
          AdminViewsActions,
      merge: (persisted, current) => ({
        ...current,
        ...sanitizeAdminViews(persisted),
      }),
    }
  )
)

/**
 * Forgets every personal view, in memory and in storage, and the server views read so far.
 * Called on logout.
 */
export function purgeAdminViews(): void {
  purgeServerViews()
  useAdminViewsStore.setState({ views: {} })
  try {
    useAdminViewsStore.persist.clearStorage()
  } catch {
    // Storage unavailable (private mode): the memory is already empty.
  }
}
