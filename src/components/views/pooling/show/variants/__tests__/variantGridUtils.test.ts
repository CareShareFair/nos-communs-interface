import { describe, expect, it } from 'vitest'

import type {
  VariantAxisView,
  VariantCombinationAvailability,
} from '../materialVariantsUtils'
import { toVariantAxes, variantKey } from '../materialVariantsUtils'
import {
  buildVariantGrid,
  capFor,
  cellState,
  setLineQuantity,
  thumbnailForValue,
} from '../variantGridUtils'

const color: VariantAxisView = {
  id: 'color',
  name: 'Couleur',
  values: [
    { id: 'yellow', label: 'Jaune' },
    { id: 'red', label: 'Rouge' },
    { id: 'green', label: 'Vert' },
  ],
}
const size: VariantAxisView = {
  id: 'size',
  name: 'Taille',
  values: [
    { id: 's', label: 'S' },
    { id: 'm', label: 'M' },
    { id: 'l', label: 'L' },
  ],
}

const combo = (
  valueIds: string[],
  labels: string[],
  stock: number,
  available: number | null = null
): VariantCombinationAvailability => ({
  key: variantKey(valueIds),
  valueIds,
  labels,
  stock,
  available,
})

const combinations = [
  combo(['yellow', 'm'], ['Jaune', 'M'], 3),
  combo(['red', 'l'], ['Rouge', 'L'], 2),
  combo(['red', 'm'], ['Rouge', 'M'], 1),
  // Out of stock: neither its row (Vert) nor its column (S) shows.
  combo(['green', 's'], ['Vert', 'S'], 0),
]

describe('buildVariantGrid', () => {
  it('puts the first axis in rows and the second in columns', () => {
    const grid = buildVariantGrid([color, size], combinations)

    expect(grid.rowAxis?.id).toBe('color')
    expect(grid.colAxis?.id).toBe('size')
    expect(grid.cellByKey.get(variantKey(['red', 'l']))?.stock).toBe(2)
    expect(grid.cellByKey.get(variantKey(['yellow', 'l']))).toBeUndefined()
  })

  it('hides rows and columns without any combination in stock', () => {
    const grid = buildVariantGrid([color, size], combinations)

    expect(grid.rows.map((v) => v.label)).toEqual(['Jaune', 'Rouge'])
    expect(grid.cols.map((v) => v.label)).toEqual(['M', 'L'])
  })

  it('lays a single axis out as one column of cells', () => {
    const grid = buildVariantGrid(
      [color],
      [combo(['yellow'], ['Jaune'], 2), combo(['red'], ['Rouge'], 1)]
    )

    expect(grid.colAxis).toBeNull()
    expect(grid.cols).toEqual([])
    expect(grid.rows.map((v) => v.id)).toEqual(['yellow', 'red'])
    expect(grid.cellByKey.get('red')?.stock).toBe(1)
  })

  it('has no row axis without axes', () => {
    expect(buildVariantGrid([], []).rowAxis).toBeNull()
  })
})

describe('cellState', () => {
  it('tells a combination that does not exist', () => {
    expect(cellState(undefined, 0, false)).toBe('missing')
  })

  it('tells a sold-out combination', () => {
    expect(cellState(combo(['red'], ['Rouge'], 0), 0, false)).toBe('soldOut')
    expect(cellState(combo(['red'], ['Rouge'], 4, 0), 0, true)).toBe('soldOut')
  })

  it('tells an empty, a selected and an over-requested combination', () => {
    const red = combo(['red'], ['Rouge'], 4, 2)
    expect(cellState(red, 0, true)).toBe('empty')
    expect(cellState(red, 2, true)).toBe('selected')
    expect(cellState(red, 3, true)).toBe('over')
  })

  it('caps by stock before dates', () => {
    expect(cellState(combo(['red'], ['Rouge'], 4), 3, false)).toBe('selected')
  })

  it('keeps an over-requested sold-out combination visible as over', () => {
    expect(cellState(combo(['red'], ['Rouge'], 4, 0), 2, true)).toBe('over')
  })
})

describe('capFor', () => {
  it('is the free units when known, the stock otherwise', () => {
    expect(capFor(combo(['red'], ['Rouge'], 4, 1))).toBe(1)
    expect(capFor(combo(['red'], ['Rouge'], 4))).toBe(4)
  })
})

describe('thumbnailForValue', () => {
  const image = (url: string, valueIds: string[]) => ({
    node: {
      contentUrl: url,
      variantValues: { edges: valueIds.map((id) => ({ node: { id } })) },
    },
  })

  it('returns the first photo tagged with the value', () => {
    const images = [
      image('general.jpg', []),
      image('red-m.jpg', ['red', 'm']),
      image('red.jpg', ['red']),
    ]
    expect(thumbnailForValue(images, 'red')).toBe('red-m.jpg')
    expect(thumbnailForValue(images, 'yellow')).toBeUndefined()
    expect(thumbnailForValue(undefined, 'red')).toBeUndefined()
  })
})

describe('setLineQuantity', () => {
  const red = combo(['red', 'm'], ['Rouge', 'M'], 4, 2)

  it('adds, updates and removes the line of a combination', () => {
    const added = setLineQuantity([], red, 1)
    expect(added).toEqual([
      { key: red.key, valueIds: red.valueIds, labels: red.labels, quantity: 1 },
    ])
    expect(setLineQuantity(added, red, 2)[0].quantity).toBe(2)
    expect(setLineQuantity(added, red, 0)).toEqual([])
  })

  it('never goes above the cap when increasing', () => {
    expect(setLineQuantity([], red, 9)[0].quantity).toBe(2)
  })

  it('keeps the position of an updated line', () => {
    const yellow = combo(['yellow', 'm'], ['Jaune', 'M'], 3)
    const lines = setLineQuantity(setLineQuantity([], red, 1), yellow, 1)
    expect(setLineQuantity(lines, red, 2).map((l) => l.key)).toEqual([
      red.key,
      yellow.key,
    ])
  })
})

describe('IRI vs UUID value ids (regression)', () => {
  const uuid = '01a0f762-e8a5-78b4-bf30-3cded5fefef3'
  const iri = `/material_variant_values/${uuid}`

  it('buildVariantGrid finds rows for axes built from IRIs', () => {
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
    const grid = buildVariantGrid(axes, [
      {
        key: uuid,
        valueIds: [uuid],
        labels: ['Jaune'],
        stock: 2,
        available: null,
      },
    ])
    expect(grid.rows).toEqual([{ id: uuid, label: 'Jaune' }])
  })

  it('thumbnailForValue matches IRI image values with a uuid', () => {
    const images = [
      {
        node: {
          contentUrl: '/img.jpg',
          variantValues: { edges: [{ node: { id: iri } }] },
        },
      },
    ]
    expect(thumbnailForValue(images, uuid)).toBe('/img.jpg')
  })
})
