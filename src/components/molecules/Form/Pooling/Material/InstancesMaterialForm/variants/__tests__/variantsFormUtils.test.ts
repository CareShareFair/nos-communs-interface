import { describe, expect, it } from 'vitest'

import {
  draftsToVariantAxesInput,
  MAX_VARIANT_AXES,
  unitTagsFromValues,
  variantAxesToDrafts,
} from '../variantsFormUtils'

const connection = <T>(items: T[]) => ({
  edges: items.map((node) => ({ node })),
})

describe('variantAxesToDrafts', () => {
  it('sorts axes and values by position, nested collections being unordered', () => {
    const drafts = variantAxesToDrafts(
      connection([
        {
          id: '/axes/2',
          name: 'Taille',
          position: 1,
          values: connection([
            { id: '/values/l', label: 'L', position: 1 },
            { id: '/values/m', label: 'M', position: 0 },
          ]),
        },
        {
          id: '/axes/1',
          name: 'Couleur',
          position: 0,
          colorsEnabled: true,
          values: connection([
            { id: '/values/r', label: 'Rouge', position: 0, color: '#d73a4a' },
          ]),
        },
      ])
    )
    expect(drafts).toEqual([
      {
        axisId: '/axes/1',
        name: 'Couleur',
        colorsEnabled: true,
        values: [{ valueId: '/values/r', label: 'Rouge', color: '#d73a4a' }],
      },
      {
        axisId: '/axes/2',
        name: 'Taille',
        colorsEnabled: false,
        values: [
          { valueId: '/values/m', label: 'M', color: null },
          { valueId: '/values/l', label: 'L', color: null },
        ],
      },
    ])
  })

  it('returns no drafts for a missing connection', () => {
    expect(variantAxesToDrafts(null)).toEqual([])
  })
})

describe('draftsToVariantAxesInput', () => {
  it(`keeps at most ${MAX_VARIANT_AXES} named axes`, () => {
    expect(MAX_VARIANT_AXES).toBe(2)
    const input = draftsToVariantAxesInput([
      { name: ' ', values: [] },
      { axisId: '/axes/1', name: ' Couleur ', values: [{ label: 'Rouge' }] },
      { name: 'Taille', values: [{ label: ' M ' }, { label: '' }] },
      { name: 'Matière', values: [{ label: 'Coton' }] },
    ])
    expect(input).toEqual([
      { id: '/axes/1', name: 'Couleur', values: [{ label: 'Rouge' }] },
      { name: 'Taille', values: [{ label: 'M' }] },
    ])
  })

  it('drops a named axis without values (empty or blank labels)', () => {
    const input = draftsToVariantAxesInput([
      { axisId: '/axes/1', name: 'Couleur', values: [] },
      { name: 'Taille', values: [{ label: '  ' }] },
      { name: 'Matière', values: [{ label: 'Coton' }] },
    ])
    expect(input).toEqual([{ name: 'Matière', values: [{ label: 'Coton' }] }])
  })

  it('sends the badge mode and the colours, even with the badges off', () => {
    const input = draftsToVariantAxesInput([
      {
        axisId: '/axes/1',
        name: 'Couleur',
        colorsEnabled: false,
        values: [
          { valueId: '/values/r', label: 'Rouge', color: '#d73a4a' },
          { label: 'Vert', color: null },
        ],
      },
    ])
    expect(input).toEqual([
      {
        id: '/axes/1',
        name: 'Couleur',
        colorsEnabled: false,
        values: [
          { id: '/values/r', label: 'Rouge', color: '#d73a4a' },
          { label: 'Vert', color: null },
        ],
      },
    ])
  })
})

describe('unitTagsFromValues', () => {
  it('maps a unit value connection to axis name → label', () => {
    expect(
      unitTagsFromValues(
        connection([
          { label: 'Rouge', axis: { name: 'Couleur' } },
          { label: 'orphan', axis: null },
        ])
      )
    ).toEqual({ Couleur: 'Rouge' })
  })
})
