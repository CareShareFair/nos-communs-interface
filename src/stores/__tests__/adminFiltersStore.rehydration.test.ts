import { beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'admin-filters-storage'

const persist = (state: unknown) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, version: 0 }))

const loadStore = async () => {
  vi.resetModules()
  const { useAdminFiltersStore } = await import('../adminFiltersStore')
  await useAdminFiltersStore.persist.rehydrate()
  return useAdminFiltersStore
}

describe('adminFiltersStore rehydration', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('revives the persisted date range filters as Date objects', async () => {
    persist({
      users: {
        filters: {
          dateRange: { startDate: '2026-11-01T23:00:00.000Z', endDate: null },
        },
      },
      materials: {
        filters: {
          dateRange: { startDate: null, endDate: '2026-11-15T23:00:00.000Z' },
        },
      },
    })

    const store = await loadStore()
    const { users } = store.getState()

    expect(users.filters.dateRange?.startDate).toBeInstanceOf(Date)
    expect(users.filters.dateRange?.startDate?.toISOString()).toBe(
      '2026-11-01T23:00:00.000Z'
    )
    expect(users.filters.dateRange?.endDate).toBeNull()
  })

  it('drops the former materials filters stored before version 1', async () => {
    persist({
      users: { filters: { email: 'a@b.c' } },
      materials: { filters: { name: 'Perceuse' } },
    })

    const store = await loadStore()

    expect(store.getState().users.filters.email).toBe('a@b.c')
    expect('materials' in store.getState()).toBe(false)
  })

  it('drops a persisted date that cannot be parsed', async () => {
    persist({
      users: {
        filters: { dateRange: { startDate: 'not-a-date', endDate: null } },
      },
    })

    const store = await loadStore()

    expect(store.getState().users.filters.dateRange?.startDate).toBeNull()
  })
})
