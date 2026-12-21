import { useCallback, useEffect, useMemo, useRef } from 'react'

import { useAdminOperationsAuth } from '../../operations/useAdminOperationsAuth'
import type { ListEntityConfig } from '../core/entityConfig'
import type { ListUrlActions, ListUrlState } from '../useListUrlState'
import { useAdminViewsStore } from './adminViewsStore'
import {
  builtinViewEntries,
  type ListViewEntry,
  mergeViewEntries,
  personalViewEntries,
  resolveActiveView,
  type SavedView,
  serverViewEntries,
} from './savedViews'
import {
  createSavedView,
  deleteSavedView,
  fetchSavedViews,
  importSavedViews,
  type SavedViewImportReport,
  type SavedViewPatch,
  type ServerSavedView,
  updateSavedView,
} from './savedViewsApi'
import { useServerViewsStore } from './serverViewsStore'

const NO_VIEWS: readonly SavedView[] = []
const NO_SERVER_VIEWS: readonly ServerSavedView[] = []

/** Server views are read again when a list opens this long after the last read. */
const REFRESH_AFTER_MS = 30_000
/** The server takes at most 50 views per import. */
const IMPORT_BATCH = 50

/** Where a new view goes: this browser, the server for oneself, or the server for the team. */
export type ViewTarget = 'local' | 'private' | 'team'

/**
 * The views of a list and what can be done with them, on top of the URL state: opening a view
 * writes its spec and points `view` at it; saving keeps the list as it is and moves the
 * pointer only. Views come from three places: the entity's configuration, this browser and
 * the server (the admin's own and the team's); server calls reject with the server's error,
 * the caller says it.
 */
export function useSavedViews<Row>(
  config: ListEntityConfig<Row>,
  state: Pick<ListUrlState, 'spec' | 'view'>,
  actions: Pick<ListUrlActions, 'setView' | 'setViewPointer'>,
  { fetchImpl }: { fetchImpl?: typeof fetch } = {}
) {
  const { entity } = config
  const personal = useAdminViewsStore(
    (store) => store.views[entity] ?? NO_VIEWS
  )
  const createView = useAdminViewsStore((store) => store.createView)
  const updateViewSpec = useAdminViewsStore((store) => store.updateViewSpec)
  const renameView = useAdminViewsStore((store) => store.renameView)
  const deleteView = useAdminViewsStore((store) => store.deleteView)
  const moveView = useAdminViewsStore((store) => store.moveView)

  const server = useServerViewsStore(
    (store) => store.views[entity] ?? NO_SERVER_VIEWS
  )
  const serverStatus = useServerViewsStore(
    (store) => store.status[entity] ?? 'idle'
  )
  const authOf = useAdminOperationsAuth()
  const authRef = useRef(authOf)
  authRef.current = authOf
  const hasToken = Boolean(authOf().token)

  useEffect(() => {
    if (!hasToken) return
    const store = useServerViewsStore.getState()
    const status = store.status[entity]
    const loadedAt = store.loadedAt[entity] ?? 0
    if (status === 'loading') return
    if (status === 'ready' && Date.now() - loadedAt < REFRESH_AFTER_MS) return
    store.setStatus(entity, 'loading')
    fetchSavedViews(entity, authRef.current(), fetchImpl).then(
      (views) => useServerViewsStore.getState().setViews(entity, views),
      () => useServerViewsStore.getState().setStatus(entity, 'error')
    )
  }, [entity, hasToken, fetchImpl])

  const builtins = useMemo(
    () => builtinViewEntries(entity, config.defaultViews),
    [entity, config.defaultViews]
  )
  const personalEntries = useMemo(
    () => personalViewEntries(personal),
    [personal]
  )
  const serverEntries = useMemo(() => serverViewEntries(server), [server])
  const views = useMemo(
    () => mergeViewEntries(builtins, personalEntries, serverEntries),
    [builtins, personalEntries, serverEntries]
  )
  const active = useMemo(
    () => resolveActiveView(views, state.view, state.spec),
    [views, state.view, state.spec]
  )

  const { setView, setViewPointer } = actions
  const { spec } = state
  const serverById = useCallback(
    (id: string) => server.find((view) => view.id === id) ?? null,
    [server]
  )

  const patch = useCallback(
    async (id: string, change: SavedViewPatch) => {
      const view = await updateSavedView(
        id,
        change,
        authRef.current(),
        fetchImpl
      )
      useServerViewsStore.getState().upsertView(view)
      return view
    },
    [fetchImpl]
  )

  const open = useCallback(
    (view: ListViewEntry) => setView(view.id, view.spec),
    [setView]
  )

  /** Overwrites the active view (local, or a server view the admin may edit) with the list. */
  const save = useCallback(async () => {
    if (active?.kind !== 'known' || active.view.builtin) return
    const { id, source, server: serverView } = active.view
    if (source === 'server') {
      if (!serverView?.canEdit) return
      await patch(id, { spec })
    } else {
      updateViewSpec(entity, id, spec)
    }
    setViewPointer(id)
  }, [active, entity, spec, updateViewSpec, setViewPointer, patch])

  /** Saves the list on screen as a new view and points the URL at it. */
  const saveAs = useCallback(
    async (name: string, target: ViewTarget = 'local') => {
      if (target === 'local') {
        const view = createView(entity, name, spec)
        setViewPointer(view.id)
        return view.id
      }
      const view = await createSavedView(
        { name, spec, visibility: target },
        authRef.current(),
        fetchImpl
      )
      useServerViewsStore.getState().upsertView(view)
      setViewPointer(view.id)
      return view.id
    },
    [createView, entity, spec, setViewPointer, fetchImpl]
  )

  const rename = useCallback(
    async (id: string, name: string) => {
      if (serverById(id)) await patch(id, { name })
      else renameView(entity, id, name)
    },
    [renameView, entity, serverById, patch]
  )

  /** The list stays on screen; the URL stops pointing at a view that no longer exists. */
  const remove = useCallback(
    async (id: string) => {
      if (serverById(id)) {
        await deleteSavedView(id, authRef.current(), fetchImpl)
        useServerViewsStore.getState().dropView(entity, id)
      } else {
        deleteView(entity, id)
      }
      if (state.view === id) setViewPointer(null)
    },
    [deleteView, entity, state.view, setViewPointer, serverById, fetchImpl]
  )

  const move = useCallback(
    (id: string, delta: -1 | 1) => moveView(entity, id, delta),
    [moveView, entity]
  )

  const togglePin = useCallback(
    async (id: string) => {
      const view = serverById(id)
      if (view) await patch(id, { pinned: !view.pinned })
    },
    [serverById, patch]
  )

  const share = useCallback(
    async (id: string, team: boolean) => {
      await patch(id, { visibility: team ? 'team' : 'private' })
    },
    [patch]
  )

  /** Watches a server view in « Aujourd'hui » from `threshold` on; null stops watching. */
  const watch = useCallback(
    async (id: string, threshold: number | null) => {
      await patch(id, { signalThreshold: threshold })
    },
    [patch]
  )

  /**
   * Sends a local view to the server (for oneself or the team) and forgets it here: the tab
   * keeps its place in the URL, pointing at the server's id.
   */
  const promote = useCallback(
    async (id: string, visibility: 'private' | 'team') => {
      const local = personal.find((view) => view.id === id)
      if (!local) return
      const view = await createSavedView(
        {
          name: local.name,
          spec: personalViewEntries([local])[0].spec,
          visibility,
        },
        authRef.current(),
        fetchImpl
      )
      useServerViewsStore.getState().upsertView(view)
      deleteView(entity, id)
      if (state.view === id) setViewPointer(view.id)
    },
    [personal, deleteView, entity, state.view, setViewPointer, fetchImpl]
  )

  /**
   * Sends every local view of this list to the server, as private views. A view created or one
   * the admin already had is forgotten here; a refused one stays in this browser.
   */
  const importLocal = useCallback(async (): Promise<SavedViewImportReport> => {
    const report: {
      created: ServerSavedView[]
      skipped: number[]
      refused: SavedViewImportReport['refused'][number][]
    } = { created: [], skipped: [], refused: [] }
    const local = [...personal]
    for (let start = 0; start < local.length; start += IMPORT_BATCH) {
      const batch = local.slice(start, start + IMPORT_BATCH)
      const answer = await importSavedViews(
        batch.map(({ name, spec: form }) => ({ name, spec: form })),
        authRef.current(),
        fetchImpl
      )
      const refused = new Set(answer.refused.map(({ index }) => index))
      answer.created.forEach((view) =>
        useServerViewsStore.getState().upsertView(view)
      )
      batch.forEach((view, index) => {
        if (refused.has(index)) return
        deleteView(entity, view.id)
        if (state.view !== view.id) return
        const created = answer.created.find(
          (candidate) => candidate.name === view.name
        )
        setViewPointer(created?.id ?? null)
      })
      report.created.push(...answer.created)
      report.skipped.push(...answer.skipped.map((index) => index + start))
      report.refused.push(
        ...answer.refused.map((item) => ({
          ...item,
          index: item.index + start,
        }))
      )
    }
    return report
  }, [personal, deleteView, entity, state.view, setViewPointer, fetchImpl])

  return {
    views,
    personalIds: personal.map(({ id }) => id),
    active,
    /** The server's views can be read and written (a token, and the last read worked). */
    serverAvailable: hasToken && serverStatus !== 'error',
    localCount: personal.length,
    open,
    save,
    saveAs,
    rename,
    remove,
    move,
    togglePin,
    share,
    watch,
    promote,
    importLocal,
  }
}

export type SavedViewsApi = ReturnType<typeof useSavedViews>
