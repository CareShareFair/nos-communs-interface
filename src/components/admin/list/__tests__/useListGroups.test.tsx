import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'

import { emptyListSpec, type ListSpec } from '../core/listSpec'
import { ListCountContext, type ListCountTransport } from '../useListCount'
import { useListGroups } from '../useListGroups'

const user = (id: string, enabled: boolean): AdminUserTableRow => ({
  id,
  lastname: id,
  fullname: id,
  email: `${id}@example.org`,
  confirmed: true,
  enabled,
})

const ROWS = [
  user('a', true),
  user('b', true),
  user('c', false),
  user('d', false),
  user('e', false),
]

const setup = (spec: ListSpec, rows = ROWS) => {
  const useFacets = vi.fn<ListCountTransport['useFacets']>(() => ({
    facets: {
      enabled: [
        { value: 'false', count: 212 },
        { value: 'true', count: 87 },
      ],
    },
    loading: false,
  }))
  const transport: ListCountTransport = {
    useCounts: () => ({ counts: [], loading: false, failed: false }),
    useFacets,
  }
  const view = renderHook(() => useListGroups(config, spec, rows), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <ListCountContext.Provider value={transport}>
        {children}
      </ListCountContext.Provider>
    ),
  })
  return { ...view, useFacets }
}

describe('useListGroups', () => {
  it('has no header, and asks no facet, when the list is not grouped', () => {
    const { result, useFacets } = setup(emptyListSpec('user'))
    expect(result.current).toBeNull()
    expect(useFacets).toHaveBeenCalledWith(null, [])
  })

  it('heads each run of a value with the list total and the page count', () => {
    const spec = { ...emptyListSpec('user'), groupBy: 'enabled' }
    const { result, useFacets } = setup(spec)
    // One facet call, on the grouped field, under the same spec.
    expect(useFacets).toHaveBeenCalledWith(spec, ['enabled'])
    expect([...result.current!.entries()]).toEqual([
      [
        0,
        {
          label: 'admin:list.users.choices.enabled',
          total: 87,
          countOnPage: 2,
        },
      ],
      [
        2,
        {
          label: 'admin:list.users.choices.disabled',
          total: 212,
          countOnPage: 3,
        },
      ],
    ])
  })

  it('names the rows without a value, and leaves an unknown total out', () => {
    const rows = [
      { ...user('a', true), city: 'Lille' },
      { ...user('b', true), city: '' },
    ]
    const { result } = setup(
      { ...emptyListSpec('user'), groupBy: 'city' },
      rows
    )
    expect([...result.current!.values()]).toEqual([
      { label: 'Lille', total: undefined, countOnPage: 1 },
      { label: 'admin:list.group.empty', total: undefined, countOnPage: 1 },
    ])
  })
})
