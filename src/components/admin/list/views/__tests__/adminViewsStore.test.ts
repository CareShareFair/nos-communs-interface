import { beforeEach, describe, expect, it } from 'vitest'

import { emptyListSpec, type ListSpec } from '../../core/listSpec'
import {
  ADMIN_VIEWS_STORAGE_KEY,
  migrateAdminViews,
  purgeAdminViews,
  sanitizeAdminViews,
  useAdminViewsStore,
} from '../adminViewsStore'

const disabled: ListSpec = {
  ...emptyListSpec('user'),
  filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
}

const stored = (overrides: Record<string, unknown> = {}) => ({
  id: 'v-abc',
  entity: 'user',
  name: 'Désactivés',
  spec: { v: 1, entity: 'user', filters: disabled.filters },
  createdAt: '2026-11-01T00:00:00.000Z',
  updatedAt: '2026-11-01T00:00:00.000Z',
  ...overrides,
})

const persisted = () =>
  JSON.parse(localStorage.getItem(ADMIN_VIEWS_STORAGE_KEY) ?? 'null')

describe('adminViewsStore', () => {
  beforeEach(() => {
    purgeAdminViews()
    localStorage.clear()
  })

  it('persists under admin-views, version 1, with the canonical spec', () => {
    const view = useAdminViewsStore
      .getState()
      .createView('user', '  Mes   désactivés ', {
        ...disabled,
        filters: [{ field: 'enabled', op: 'in', values: ['false', 'false'] }],
      })
    expect(view.id).toMatch(/^v-[0-9a-z]{8}$/)
    expect(view.name).toBe('Mes désactivés')
    expect(persisted()).toMatchObject({
      version: 1,
      state: {
        views: {
          user: [
            {
              id: view.id,
              spec: {
                v: 1,
                entity: 'user',
                filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
              },
            },
          ],
        },
      },
    })
  })

  it('renames, updates, moves and deletes', () => {
    const store = useAdminViewsStore.getState()
    const a = store.createView('user', 'A', disabled)
    const b = store.createView('user', 'B', emptyListSpec('user'))
    store.renameView('user', a.id, 'A bis')
    store.updateViewSpec('user', b.id, disabled)
    store.moveView('user', b.id, -1)
    store.moveView('user', b.id, -1) // already first: unchanged
    let views = useAdminViewsStore.getState().views.user ?? []
    expect(views.map(({ name }) => name)).toEqual(['B', 'A bis'])
    expect(views[0].spec.filters).toEqual(disabled.filters)
    store.deleteView('user', a.id)
    views = useAdminViewsStore.getState().views.user ?? []
    expect(views.map(({ id }) => id)).toEqual([b.id])
  })

  it('purges memory and storage on logout', () => {
    useAdminViewsStore.getState().createView('user', 'dupont', {
      ...emptyListSpec('user'),
      search: 'dupont',
    })
    expect(localStorage.getItem(ADMIN_VIEWS_STORAGE_KEY)).not.toBeNull()
    purgeAdminViews()
    expect(useAdminViewsStore.getState().views).toEqual({})
    expect(localStorage.getItem(ADMIN_VIEWS_STORAGE_KEY)).toBeNull()
  })

  it('drops a state written before version 1', () => {
    expect(migrateAdminViews({ views: { user: [stored()] } }, 0)).toEqual({
      views: {},
    })
    expect(
      migrateAdminViews({ views: { user: [stored()] } }, 1).views.user
    ).toHaveLength(1)
  })

  it('keeps only views it can trust when reading storage back', () => {
    const state = sanitizeAdminViews({
      views: {
        user: [
          stored(),
          stored(), // same id twice
          stored({
            id: 'v-x',
            spec: {
              v: 1,
              entity: 'user',
              filters: [{ field: 'enabled', op: 'nope', values: [] }],
            },
          }),
          stored({ id: 'v-y', entity: 'material' }),
          stored({ id: 'v-z', name: '   ' }),
          'garbage',
        ],
        bogus: [stored()],
      },
    })
    expect(state.views.user?.map(({ id }) => id)).toEqual(['v-abc'])
    expect(Object.keys(state.views)).toEqual(['user'])
    expect(sanitizeAdminViews(null)).toEqual({ views: {} })
  })

  it('rehydrates from storage through the migration', async () => {
    localStorage.setItem(
      ADMIN_VIEWS_STORAGE_KEY,
      JSON.stringify({ state: { views: { user: [stored()] } }, version: 1 })
    )
    await useAdminViewsStore.persist.rehydrate()
    expect(useAdminViewsStore.getState().views.user?.[0].name).toBe(
      'Désactivés'
    )

    localStorage.setItem(
      ADMIN_VIEWS_STORAGE_KEY,
      JSON.stringify({ state: { views: { user: [stored()] } }, version: 0 })
    )
    await useAdminViewsStore.persist.rehydrate()
    expect(useAdminViewsStore.getState().views).toEqual({})
  })
})
