import { expect, it } from 'vitest'

import {
  clauseProblem,
  LIST_FIELD_TYPE_OPS,
  type ListEntityConfig,
} from '../entityConfig'
import { LIST_IDENTIFIER_PATTERN } from '../listSpec'

/** A server list definition, as its snapshot (`__fixtures__/list-definition-*.json`) holds it. */
export interface ListDefinitionSnapshot {
  readonly entity: string
  readonly hasDemo: boolean
  readonly fields: readonly {
    readonly key: string
    readonly type: string
    readonly ops: readonly string[]
    readonly sortable: boolean
    readonly facetable: boolean
    readonly choices: readonly string[] | null
    readonly multiValued?: boolean
  }[]
}

/** The front type each server type may be rendered as. */
const RENDERED_AS: Record<string, readonly string[]> = {
  text: ['text'],
  bool: ['choice', 'status'],
  choice: ['choice', 'status'],
  date: ['date'],
  number: ['number'],
}

/**
 * The checks every entity config passes against its server definition: it may leave a field,
 * an operator or a facet out, never offer one the server does not have. Called inside a
 * `describe` of the entity's test.
 */
export function itRendersTheDefinition<Row>(
  config: ListEntityConfig<Row>,
  definition: ListDefinitionSnapshot
) {
  const serverField = (id: string) =>
    definition.fields.find(({ key }) => key === id)

  it('is about the entity of the definition', () => {
    expect(config.entity).toBe(definition.entity)
    expect(config.demo.supported).toBe(definition.hasDemo)
  })

  it('has unique, well-formed field ids, all declared by the server', () => {
    const ids = config.fields.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) {
      expect(id).toMatch(LIST_IDENTIFIER_PATTERN)
      expect(serverField(id), id).toBeDefined()
    }
  })

  it('renders each field with a type that renders the server’s', () => {
    for (const field of config.fields) {
      const server = serverField(field.id)!
      const renderedAs = server.multiValued
        ? ['choice']
        : RENDERED_AS[server.type]
      expect(renderedAs, field.id).toContain(field.type)
    }
  })

  it('offers per field only operators the server accepts and its type renders', () => {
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

  it('sorts, counts and groups only where the server does', () => {
    for (const field of config.fields) {
      const server = serverField(field.id)!
      if (field.sortable) expect(server.sortable, field.id).toBe(true)
      if (field.facetable) expect(server.facetable, field.id).toBe(true)
      if (field.groupable && !field.multiValued) {
        expect(server.facetable && server.sortable, field.id).toBe(true)
        expect(field.value, field.id).toBeDefined()
      }
    }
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
        expect(clauseProblem(config, filter), JSON.stringify(filter)).toBeNull()
    for (const field of config.tiles?.fields ?? [])
      expect(config.fields.some(({ id }) => id === field)).toBe(true)
    for (const view of config.defaultViews)
      for (const { field } of view.spec.sort ?? [])
        expect(serverField(field)?.sortable, field).toBe(true)
    // `adminListCounts` takes at most eight specs: one per tile.
    expect(config.tiles?.tiles.length ?? 0).toBeLessThanOrEqual(8)
    const ids = config.defaultViews.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
  })
}
