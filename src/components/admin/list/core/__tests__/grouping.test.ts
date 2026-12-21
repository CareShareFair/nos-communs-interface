import { describe, expect, it } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'
import type { AdminUserTableRow } from '@/components/molecules/Table/User/useAdminUserTableColumns'

import { fieldOf } from '../entityConfig'
import {
  groupableFields,
  groupKeyOf,
  groupStarts,
  groupTotal,
} from '../grouping'

const user = (patch: Partial<AdminUserTableRow>): AdminUserTableRow => ({
  id: `/users/${patch.lastname ?? 'x'}`,
  lastname: 'x',
  fullname: 'x',
  email: 'x@example.org',
  confirmed: true,
  enabled: true,
  ...patch,
})

describe('grouping a list', () => {
  it('offers the groupable fields of the config', () => {
    expect(groupableFields(config).map(({ id }) => id)).toEqual([
      'city',
      'enabled',
      'confirmed',
      'totpEnabled',
      'community',
      'network',
    ])
  })

  it('reads a row value as a clause writes it, with null for none', () => {
    const enabled = fieldOf(config, 'enabled')!
    const city = fieldOf(config, 'city')!
    const totp = fieldOf(config, 'totpEnabled')!
    expect(groupKeyOf(enabled, user({ enabled: false }))).toBe('false')
    expect(groupKeyOf(city, user({ city: 'Lille' }))).toBe('Lille')
    // The empty string falls in the facets' null bucket, as `is_empty` does.
    expect(groupKeyOf(city, user({ city: '' }))).toBeNull()
    expect(groupKeyOf(city, user({}))).toBeNull()
    // No answer is « non », as the filter reads it.
    expect(groupKeyOf(totp, user({}))).toBe('false')
  })

  it('starts a group on the first row and on every change of value', () => {
    const rows = ['true', 'true', 'false', 'false', 'false', null]
    expect(groupStarts(rows, (row) => row)).toEqual([
      { index: 0, key: 'true', countOnPage: 2 },
      { index: 2, key: 'false', countOnPage: 3 },
      { index: 5, key: null, countOnPage: 1 },
    ])
  })

  it('starts a new header when a value comes back later in the page', () => {
    // The server sorts by the group first, so this only happens with a stale page: the
    // header then says so rather than merging two runs.
    expect(
      groupStarts(['a', 'b', 'a'], (row) => row).map(({ index }) => index)
    ).toEqual([0, 1, 2])
  })

  it('has no group on an empty page', () => {
    expect(groupStarts([], () => null)).toEqual([])
  })

  it('takes a group total from the facet of the field, null bucket included', () => {
    const buckets = [
      { value: 'Lille', count: 12 },
      { value: null, count: 40 },
    ]
    expect(groupTotal(buckets, 'Lille')).toBe(12)
    expect(groupTotal(buckets, null)).toBe(40)
    // Beyond the 50 values a facet keeps, or before it loaded: unknown, never 0.
    expect(groupTotal(buckets, 'Roubaix')).toBeUndefined()
    expect(groupTotal(undefined, 'Lille')).toBeUndefined()
  })
})
