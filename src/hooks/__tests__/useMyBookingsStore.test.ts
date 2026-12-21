import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { useMyBookingsStore as UseMyBookingsStore } from '@/hooks/useMyBookingsStore'
import type { useMyBookingsListViewStore as UseMyBookingsListViewStore } from '@/stores/listViewConfigs'

let useMyBookingsStore: typeof UseMyBookingsStore
let useMyBookingsListViewStore: typeof UseMyBookingsListViewStore

const pageInfo = {
  startCursor: 'MA==',
  endCursor: 'MTQ=',
  hasNextPage: true,
  hasPreviousPage: false,
}

describe('useMyBookingsStore', () => {
  // Fresh modules and storage per test: the persisted store reads localStorage
  // when created. An in-memory Storage keeps the test independent from the Web
  // Storage the runtime may or may not expose.
  beforeEach(async () => {
    const items = new Map<string, string>()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, String(value)),
      removeItem: (key: string) => items.delete(key),
      clear: () => items.clear(),
      key: (index: number) => [...items.keys()][index] ?? null,
      get length() {
        return items.size
      },
    })
    vi.resetModules()
    ;({ useMyBookingsStore } = await import('@/hooks/useMyBookingsStore'))
    ;({ useMyBookingsListViewStore } = await import('@/stores/listViewConfigs'))
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the active bookings by default, the finished ones in their view', () => {
    const { result } = renderHook(() => useMyBookingsStore('owner'))

    expect(result.current.view).toBe('all')
    expect(result.current.queryVariables.statuses).toEqual([
      'pending',
      'counter_proposal',
      'confirmed',
    ])

    act(() => result.current.setView('finished'))

    expect(result.current.queryVariables.statuses).toEqual([
      'returned',
      'canceled',
      'rejected',
      'closed',
    ])
  })

  it('asks for the lender or the borrower side', () => {
    const owner = renderHook(() => useMyBookingsStore('owner'))
    const applicant = renderHook(() => useMyBookingsStore('applicant'))

    expect(owner.result.current.queryVariables.scope).toBe('asOwner')
    expect(applicant.result.current.queryVariables.scope).toBe('asApplicant')
    expect(owner.result.current.countsVariables.scope).toBe('asOwner')
  })

  it('sends the cursor of the next page under the names the queries declare', () => {
    const { result } = renderHook(() => useMyBookingsStore('owner'))

    act(() => result.current.pagination.goToNextPage(pageInfo))

    expect(result.current.queryVariables).toMatchObject({
      afterCursor: 'MTQ=',
      beforeCursor: undefined,
    })
  })

  it('goes back to the first page when a filter changes', () => {
    const { result } = renderHook(() => useMyBookingsStore('owner'))

    act(() => result.current.pagination.goToNextPage(pageInfo))
    act(() => result.current.setView('late'))

    expect(result.current.queryVariables.afterCursor).toBeUndefined()
    expect(result.current.queryVariables.beforeCursor).toBeUndefined()
  })

  it('turns the old "show archived" switch into the finished view', async () => {
    localStorage.setItem(
      'my-bookings-list-view',
      JSON.stringify({
        version: 0,
        state: {
          viewMode: 'table',
          pageSize: 25,
          filters: {
            statuses: ['pending'],
            showArchived: true,
            filterByMyRequests: false,
            selectedNetworkCircleSlugs: [],
          },
        },
      })
    )
    vi.resetModules()
    const { useMyBookingsListViewStore: freshStore } =
      await import('@/stores/listViewConfigs')
    await freshStore.persist.rehydrate()

    const state = freshStore.getState()
    expect(state.pageSize).toBe(25)
    expect(state.filters.view).toBe('finished')
    expect(state.filters).not.toHaveProperty('showArchived')
    expect(state.filters).not.toHaveProperty('statuses')
  })

  it('narrows the list and the counters to the words and the picks', () => {
    const { result } = renderHook(() => useMyBookingsStore('owner'))

    act(() => result.current.setSearch('p'))
    expect(result.current.queryVariables.search).toBeUndefined()

    act(() => result.current.setSearch('perceuse'))
    act(() =>
      result.current.addPick({ kind: 'person', slug: 'nathalie', label: 'N' })
    )

    expect(result.current.queryVariables).toMatchObject({
      personSlugs: ['nathalie'],
    })
    // Picking a suggestion replaces the words typed to find it.
    expect(result.current.queryVariables.search).toBeUndefined()
    expect(result.current.countsVariables.personSlugs).toEqual(['nathalie'])

    act(() => result.current.clearNarrowing())
    expect(result.current.queryVariables.personSlugs).toBeUndefined()
  })

  it('does not persist the statuses', () => {
    renderHook(() => useMyBookingsStore('owner'))

    expect(useMyBookingsListViewStore.getState().filters).not.toHaveProperty(
      'statuses'
    )
  })
})
