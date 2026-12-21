import { describe, expect, it } from 'vitest'

import type { BatchBookingLine } from '../batchBooking'
import {
  type BatchLineDetails,
  incompleteLines,
  lineHasPanel,
  lineIncomplete,
  lineNeedsVariants,
  toBatchLineDetails,
  variantLinesSummary,
} from '../batchLineDetails'

const axes = {
  edges: [
    {
      node: {
        id: '/material_variant_axes/a-1',
        name: 'Couleur',
        colorsEnabled: true,
        values: {
          edges: [
            {
              node: {
                id: '/material_variant_values/v-rouge',
                label: 'Rouge',
                color: '#f00',
              },
            },
            {
              node: {
                id: '/material_variant_values/v-bleu',
                label: 'Bleu',
                color: '#00f',
              },
            },
          ],
        },
      },
    },
  ],
}

const line = (
  materialId: string,
  variantLines: BatchBookingLine['variantLines'] = []
): BatchBookingLine => ({
  materialId,
  slug: materialId,
  name: materialId,
  lenderLabel: null,
  quantity: 2,
  cover: null,
  owner: { label: 'MJC', src: null, kind: 'circle' },
  variantLines,
})

const plain: BatchLineDetails = {
  name: 'Chaise',
  requireValidInsurance: false,
  axes: [],
  hasOptions: false,
}

describe('toBatchLineDetails', () => {
  it('reads the axes a bookable unit carries, the options and the insurance', () => {
    const details = toBatchLineDetails(
      {
        id: '/materials/m-1',
        name: 'Chaise coque',
        requireValidInsurance: true,
        instanceManagementEnabled: true,
        bookableVariantValueIds: ['v-rouge'],
        variantAxes: axes,
        materialOptions: { totalCount: 2 },
      },
      'fallback'
    )

    expect(details).toEqual({
      name: 'Chaise coque',
      requireValidInsurance: true,
      axes: [
        {
          id: '/material_variant_axes/a-1',
          name: 'Couleur',
          colorsEnabled: true,
          values: [{ id: 'v-rouge', label: 'Rouge', color: '#f00' }],
        },
      ],
      hasOptions: true,
    })
    expect(lineNeedsVariants(details)).toBe(true)
    expect(lineHasPanel(details)).toBe(true)
  })

  it('offers nothing to pick without unit management, whatever the axes kept', () => {
    const details = toBatchLineDetails(
      {
        id: '/materials/m-1',
        instanceManagementEnabled: false,
        variantAxes: axes,
        materialOptions: { totalCount: 0 },
      },
      'Chaise'
    )

    expect(details).toEqual(plain)
    expect(lineNeedsVariants(details)).toBe(false)
    expect(lineHasPanel(details)).toBe(false)
    expect(lineHasPanel(undefined)).toBe(false)
    expect(lineHasPanel({ ...plain, hasOptions: true })).toBe(true)
  })
})

describe('incomplete lines', () => {
  const withVariants: BatchLineDetails = {
    ...plain,
    axes: [
      { id: 'a', name: 'Couleur', values: [{ id: 'v-rouge', label: 'Rouge' }] },
    ],
  }
  const rouge = {
    key: 'v-rouge',
    valueIds: ['v-rouge'],
    labels: ['Rouge'],
    quantity: 2,
  }

  it('is a line with variants and no composition yet', () => {
    expect(lineIncomplete(line('m-1'), withVariants)).toBe(true)
    expect(lineIncomplete(line('m-1', [rouge]), withVariants)).toBe(false)
    expect(
      lineIncomplete(line('m-1', [{ ...rouge, quantity: 0 }]), withVariants)
    ).toBe(true)
    // Unknown details, or no variants: nothing to complete.
    expect(lineIncomplete(line('m-1'), undefined)).toBe(false)
    expect(lineIncomplete(line('m-1'), plain)).toBe(false)
  })

  it('lists the lines of the request still to complete', () => {
    const request = {
      lines: [line('m-1'), line('m-2'), line('m-3', [rouge])],
      from: '2026-06-14',
      to: '2026-06-14',
    }
    const detailsOf = new Map([
      ['m-1', withVariants],
      ['m-2', plain],
      ['m-3', withVariants],
    ])

    expect(
      incompleteLines(request, detailsOf).map((l) => l.materialId)
    ).toEqual(['m-1'])
    expect(incompleteLines(request, new Map())).toEqual([])
  })

  it('sums the composition up in a few words', () => {
    expect(
      variantLinesSummary([
        rouge,
        {
          key: 'v-bleu|v-l',
          valueIds: ['v-bleu', 'v-l'],
          labels: ['Bleu', 'L'],
          quantity: 1,
        },
        { key: 'v-vert', valueIds: ['v-vert'], labels: ['Vert'], quantity: 0 },
      ])
    ).toBe('Rouge ×2, Bleu · L ×1')
    expect(variantLinesSummary([])).toBe('')
  })
})
