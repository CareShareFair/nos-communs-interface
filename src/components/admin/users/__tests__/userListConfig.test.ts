import { describe, expect, it } from 'vitest'

import definition from '@/components/admin/list/core/__fixtures__/list-definition-user.json'
import {
  clauseProblem,
  LIST_FIELD_TYPE_OPS,
} from '@/components/admin/list/core/entityConfig'
import { LIST_IDENTIFIER_PATTERN } from '@/components/admin/list/core/listSpec'

import { USER_LIST_CONFIG as config } from '../userListConfig'

/**
 * The config renders the server's `UserListDefinition` (its snapshot, copied from `back`): it
 * may leave a field, an operator or a facet out, never offer one the server does not have.
 */
const serverField = (id: string) =>
  definition.fields.find(({ key }) => key === id)

/** The front type each server type may be rendered as. */
const RENDERED_AS: Record<string, readonly string[]> = {
  text: ['text'],
  bool: ['choice', 'status'],
  choice: ['choice', 'status'],
  date: ['date'],
  number: ['number'],
}

describe('the users list config', () => {
  it('is about the entity of the definition', () => {
    expect(config.entity).toBe(definition.entity)
    expect(config.demo.supported).toBe(definition.hasDemo)
  })

  it('has unique, well-formed field ids', () => {
    const ids = config.fields.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    ids.forEach((id) => expect(id).toMatch(LIST_IDENTIFIER_PATTERN))
  })

  it('names only fields the server declares, with a type that renders theirs', () => {
    for (const field of config.fields) {
      const server = serverField(field.id)
      expect(server, field.id).toBeDefined()
      // A multi-valued text field holds records (communities): picked as choices.
      const renderedAs =
        'multiValued' in server! && server.multiValued
          ? ['choice']
          : RENDERED_AS[server!.type]
      expect(renderedAs, field.id).toContain(field.type)
    }
  })

  it('marks multi-valued exactly the fields the server does, and looks their values up', () => {
    for (const field of config.fields) {
      const server = serverField(field.id)!
      const multi = 'multiValued' in server && server.multiValued === true
      expect(!!field.multiValued, field.id).toBe(multi)
      if (multi) expect(field.values?.source, field.id).toBe(field.id)
    }
  })

  it('offers per field only operators the server accepts on it, and its type renders', () => {
    for (const field of config.fields) {
      const server = serverField(field.id)!
      for (const op of field.ops) {
        expect(server.ops, `${field.id} ${op}`).toContain(op)
        expect(LIST_FIELD_TYPE_OPS[field.type], `${field.id} ${op}`).toContain(
          op
        )
      }
    }
  })

  it('offers only the choices the server knows', () => {
    for (const field of config.fields.filter(({ choices }) => choices)) {
      const server = serverField(field.id)!
      for (const { value } of field.choices!)
        expect(server.choices, `${field.id} ${value}`).toContain(value)
    }
  })

  it('sorts and counts only where the server does', () => {
    for (const field of config.fields) {
      const server = serverField(field.id)!
      if (field.sortable) expect(server.sortable, field.id).toBe(true)
      if (field.facetable) expect(server.facetable, field.id).toBe(true)
    }
  })

  it('groups only by fields the server both counts and sorts, or counts and repeats', () => {
    const groupable = config.fields.filter(({ groupable }) => groupable)
    expect(groupable.map(({ id }) => id)).toEqual([
      'city',
      'enabled',
      'confirmed',
      'totpEnabled',
      'community',
      'network',
    ])
    for (const field of groupable) {
      const server = serverField(field.id)!
      if (field.multiValued) {
        // Served as (row, group) pairs: no sort, no value read from the row.
        expect(server.facetable, field.id).toBe(true)
        continue
      }
      expect(server.facetable && server.sortable, field.id).toBe(true)
      expect(field.value, field.id).toBeDefined()
    }
  })

  it('sorts the communities and networks columns by their first name', () => {
    const sortOf = (column: string) =>
      config.fields.find((field) => field.sortable && field.column === column)
        ?.id
    expect(sortOf('communities')).toBe('firstCommunityName')
    expect(sortOf('networks')).toBe('firstNetworkName')
  })

  it('opens on the empty spec', () => {
    expect(config.defaultViews[0].spec).toEqual({})
  })

  it('names only permitted fields, operators and sorts in its presets and views', () => {
    const presets = [
      ...(config.tiles?.tiles ?? []),
      ...config.quickFilters,
      ...config.defaultViews.map((view) => ({
        filters: view.spec.filters ?? [],
      })),
    ]
    for (const preset of presets)
      for (const filter of preset.filters)
        expect(clauseProblem(config, filter)).toBeNull()
    for (const field of config.tiles?.fields ?? [])
      expect(config.fields.some(({ id }) => id === field)).toBe(true)
    for (const view of config.defaultViews)
      for (const { field } of view.spec.sort ?? [])
        expect(serverField(field)?.sortable, field).toBe(true)
    // `adminListCounts` takes at most eight specs: one per tile.
    expect(config.tiles?.tiles.length ?? 0).toBeLessThanOrEqual(8)
  })
})
