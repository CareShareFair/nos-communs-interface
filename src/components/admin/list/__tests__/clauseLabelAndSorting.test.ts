import { describe, expect, it } from 'vitest'

import { USER_LIST_CONFIG as config } from '@/components/admin/users/userListConfig'
import fr from '@/translations/fr/admin.json'

import { clauseLabel, formatDay } from '../clauseLabel'
import { fieldOf } from '../core/entityConfig'
import type { ListFilter } from '../core/listSpec'
import { fromSortingState, toSortingState } from '../listSorting'

/** A minimal i18next: French admin strings, `{{var}}` interpolation, `_one`/`_other` plurals. */
const t = (key: string, options: Record<string, unknown> = {}): string => {
  const path = key.replace(/^admin:/, '').split('.')
  const lookup = (keys: string[]) =>
    keys.reduce<unknown>(
      (node, part) => (node as Record<string, unknown> | undefined)?.[part],
      fr
    )
  let value = lookup(path)
  if (typeof options.count === 'number' && typeof value !== 'string') {
    const last = path[path.length - 1]
    const suffix = options.count === 1 ? '_one' : '_other'
    value = lookup([...path.slice(0, -1), last + suffix])
  }
  if (typeof value !== 'string') return key
  return value.replace(/\{\{(\w+)\}\}/g, (_, name) =>
    String(options[name] ?? '')
  )
}

const label = (filter: ListFilter) =>
  clauseLabel(fieldOf(config, filter.field), filter, t)

describe('clauseLabel', () => {
  it('reads a choice with its labels', () => {
    expect(label({ field: 'enabled', op: 'in', values: ['false'] })).toBe(
      'Compte est désactivé'
    )
    expect(
      label({ field: 'enabled', op: 'not_in', values: ['true', 'false'] })
    ).toBe('Compte n’est pas actif ou désactivé')
  })

  it('reads text and dates', () => {
    expect(label({ field: 'lastname', op: 'contains', values: ['du'] })).toBe(
      'Nom contient du'
    )
    expect(
      label({
        field: 'createdAt',
        op: 'between',
        values: ['2026-11-01', '2026-11-15'],
      })
    ).toBe('Créé le entre le 01/11/2026 et le 15/11/2026')
    expect(label({ field: 'createdAt', op: 'last', values: ['30d'] })).toBe(
      'Créé le : 30 derniers jours'
    )
    expect(label({ field: 'createdAt', op: 'last', values: ['1w'] })).toBe(
      'Créé le : dernière semaine'
    )
  })

  it('reads the negative and exact text operators, and emptiness', () => {
    expect(
      label({ field: 'lastname', op: 'not_contains', values: ['du'] })
    ).toBe('Nom ne contient pas du')
    expect(label({ field: 'city', op: 'in', values: ['Lille', 'Lens'] })).toBe(
      'Ville est Lille ou Lens'
    )
    expect(label({ field: 'lastLoginAt', op: 'is_empty', values: [] })).toBe(
      'Dernière connexion est vide'
    )
  })

  it('falls back on the raw field and value', () => {
    expect(
      label({ field: 'phoneNumber', op: 'contains', values: ['06'] })
    ).toBe('phoneNumber contient 06')
    expect(formatDay('oops')).toBe('oops')
  })
})

describe('sorting', () => {
  it('maps fields to the columns that show them, and back', () => {
    const sort = [
      { field: 'lastname', dir: 'asc' as const },
      { field: 'createdAt', dir: 'desc' as const },
    ]
    const state = toSortingState(config, sort)
    expect(state).toEqual([
      { id: 'fullname', desc: false },
      { id: 'createdAt', desc: true },
    ])
    expect(fromSortingState(config, state)).toEqual(sort)
  })

  it('lets a count share a multi-sort', () => {
    expect(
      fromSortingState(config, [
        { id: 'createdAt', desc: true },
        { id: 'managedMaterialsCount', desc: true },
      ])
    ).toEqual([
      { field: 'createdAt', dir: 'desc' },
      { field: 'managedMaterialsCount', dir: 'desc' },
    ])
  })

  it('ignores columns that sort nothing and keeps three keys at most', () => {
    expect(
      fromSortingState(config, [
        { id: 'avatar', desc: false },
        { id: 'fullname', desc: false },
        { id: 'postalCode', desc: false },
        { id: 'enabled', desc: true },
        { id: 'createdAt', desc: true },
      ]).map(({ field }) => field)
    ).toEqual(['lastname', 'postalCode', 'enabled'])
  })
})
