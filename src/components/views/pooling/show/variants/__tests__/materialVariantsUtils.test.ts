import { describe, expect, it } from 'vitest'

import {
  bookingVariantLines,
  filterImagesForLines,
  hasVariantConflict,
  parseVariantAvailability,
  toVariantAxes,
  valueBadgeColor,
  variantKey,
  variantLinesToInput,
  variantLinesTotal,
} from '../materialVariantsUtils'

const image = (id: string, valueIds: string[]) => ({
  node: {
    id,
    variantValues: { edges: valueIds.map((v) => ({ node: { id: v } })) },
  },
})

const line = (valueIds: string[], labels: string[], quantity: number) => ({
  key: variantKey(valueIds),
  valueIds,
  labels,
  quantity,
})

describe('materialVariantsUtils', () => {
  it('drops axes without values', () => {
    const axes = toVariantAxes({
      edges: [
        {
          node: {
            id: 'color',
            name: 'Couleur',
            values: { edges: [{ node: { id: 'red', label: 'Rouge' } }] },
          },
        },
        { node: { id: 'size', name: 'Taille', values: { edges: [] } } },
      ],
    })
    expect(axes.map((axis) => axis.name)).toEqual(['Couleur'])
  })

  it('carries the colour badges of the axes and values', () => {
    const [color, size] = toVariantAxes({
      edges: [
        {
          node: {
            id: 'color',
            name: 'Couleur',
            colorsEnabled: true,
            values: {
              edges: [
                {
                  node: { id: '/values/red', label: 'Rouge', color: '#d73a4a' },
                },
              ],
            },
          },
        },
        {
          node: {
            id: 'size',
            name: 'Taille',
            values: { edges: [{ node: { id: 's', label: 'S' } }] },
          },
        },
      ],
    })
    expect(color.colorsEnabled).toBe(true)
    expect(color.values).toEqual([
      { id: 'red', label: 'Rouge', color: '#d73a4a' },
    ])
    expect(size.colorsEnabled).toBe(false)
  })

  it('shows a value colour only when its axis has colour badges on', () => {
    const red = { color: '#d73a4a' }
    expect(valueBadgeColor({ colorsEnabled: true }, red)).toBe('#d73a4a')
    expect(valueBadgeColor({ colorsEnabled: true }, { color: null })).toBe(null)
    expect(valueBadgeColor({ colorsEnabled: false }, red)).toBe(null)
    expect(valueBadgeColor(null, red)).toBe(null)
  })

  it('parses the availability payload and keys combinations by sorted ids', () => {
    const combos = parseVariantAvailability(
      JSON.stringify([
        {
          valueIds: ['s', 'red'],
          labels: ['Rouge', 'S'],
          stock: 5,
          available: 2,
        },
        { valueIds: ['red'], labels: ['Rouge'], stock: 1 },
        { broken: true },
      ])
    )
    expect(combos).toHaveLength(2)
    expect(combos[0]).toMatchObject({ key: 'red|s', stock: 5, available: 2 })
    expect(combos[1].available).toBeNull()
    expect(parseVariantAvailability('{nope')).toEqual([])
  })

  it('turns a composition into the API argument and a total', () => {
    const lines = [
      line(['red', 's'], ['Rouge', 'S'], 20),
      line(['red', 'l'], ['Rouge', 'L'], 0),
    ]
    expect(variantLinesToInput(lines)).toEqual([
      { valueIds: ['red', 's'], quantity: 20 },
    ])
    expect(variantLinesToInput([lines[1]])).toBeUndefined()
    expect(variantLinesTotal(lines)).toBe(20)
  })

  it('shows chosen combinations photos first, general ones after, hides the rest', () => {
    const edges = [
      image('general', []),
      image('blue', ['blue']),
      image('red', ['red']),
      image('red-s', ['red', 's']),
    ]
    const result = filterImagesForLines(edges, [
      line(['red', 's'], ['Rouge', 'S'], 1),
    ])
    expect(result.map((edge) => edge.node.id)).toEqual([
      'red',
      'red-s',
      'general',
    ])
    expect(filterImagesForLines(edges, [])).toBe(edges)
  })

  it('reads a booking lines connection with availability and conflicts', () => {
    const lines = bookingVariantLines({
      edges: [
        {
          node: {
            id: 'l1',
            quantity: 20,
            label: 'Rouge · M',
            selection: [
              {
                axisName: 'Couleur',
                valueId: 'red',
                valueLabel: 'Rouge',
              },
              { axisName: 'Taille', valueId: 'm', valueLabel: 'M' },
            ],
            combinationKey: 'm|red',
            availableForPeriod: 12,
            conflicts: [
              {
                bookingSlug: 'B-42',
                borrowerName: 'Maison des jeunes',
                startDate: '2026-10-09',
                endDate: '2026-10-11',
                quantity: 8,
              },
              {
                bookingSlug: 'B-43',
                borrowerName: '',
                startDate: '2026-10-10',
                endDate: '2026-10-10',
                quantity: 2,
                ownerUnavailability: true,
              },
              { borrowerName: 'broken' },
              null,
            ],
          },
        },
        {
          node: {
            id: 'l2',
            quantity: 30,
            label: 'Rouge · L',
            selection: null,
            combinationKey: 'l|red',
            conflicts: 'nope',
          },
        },
      ],
    })
    expect(lines[0]).toMatchObject({
      valueIds: ['red', 'm'],
      labels: ['Rouge', 'M'],
      axisNames: ['Couleur', 'Taille'],
      combinationKey: 'm|red',
      availableForPeriod: 12,
    })
    expect(lines[0].conflicts).toEqual([
      {
        bookingSlug: 'B-42',
        borrowerName: 'Maison des jeunes',
        startDate: '2026-10-09',
        endDate: '2026-10-11',
        quantity: 8,
        ownerUnavailability: false,
      },
      {
        bookingSlug: 'B-43',
        borrowerName: '',
        startDate: '2026-10-10',
        endDate: '2026-10-10',
        quantity: 2,
        ownerUnavailability: true,
      },
    ])
    expect(lines[1]).toMatchObject({
      valueIds: ['l', 'red'],
      labels: ['Rouge', 'L'],
      axisNames: [],
      availableForPeriod: null,
      conflicts: [],
    })
    expect(hasVariantConflict(lines)).toBe(true)
    expect(hasVariantConflict([{ ...lines[0], quantity: 12 }])).toBe(false)
    expect(hasVariantConflict([lines[1]])).toBe(false)
    expect(bookingVariantLines(null)).toEqual([])
  })
})

describe('IRI vs UUID value ids (regression)', () => {
  const uuid = '01a0f762-e8a5-78b4-bf30-3cded5fefef3'
  const iri = `/material_variant_values/${uuid}`

  it('toVariantAxes normalises value ids to plain uuids', () => {
    const axes = toVariantAxes({
      edges: [
        {
          node: {
            id: '/material_variant_axes/a1',
            name: 'Couleur',
            values: { edges: [{ node: { id: iri, label: 'Jaune' } }] },
          },
        },
      ],
    })
    expect(axes[0].values).toEqual([{ id: uuid, label: 'Jaune' }])
  })

  it('filterImagesForLines matches IRI image values against uuid lines', () => {
    const tagged = {
      node: { variantValues: { edges: [{ node: { id: iri } }] } },
    }
    const other = {
      node: {
        variantValues: {
          edges: [{ node: { id: '/material_variant_values/other' } }],
        },
      },
    }
    const general = { node: { variantValues: { edges: [] } } }
    const result = filterImagesForLines(
      [other, general, tagged],
      [{ key: uuid, valueIds: [uuid], labels: ['Jaune'], quantity: 1 }]
    )
    expect(result).toEqual([tagged, general])
  })
})
