import { describe, expect, it } from 'vitest'

import { combinationKey } from '../InstancesMaterialForm/variants/variantStockUtils'
import {
  instanceDraftsFromMaterial,
  savedMaterialFormDrafts,
} from '../materialFormDrafts'

const edges = <T>(items: T[]) => ({ edges: items.map((node) => ({ node })) })

const tag = (axis: string, label: string) => ({ label, axis: { name: axis } })

/** A saved material as updateMaterial returns it: positions out of order. */
const saved = {
  slug: 't-shirt-demo',
  variantAxes: edges([
    {
      id: '/axes/2',
      name: 'Taille',
      position: 1,
      values: edges([{ id: '/values/3', label: 'S', position: 0 }]),
    },
    {
      id: '/axes/1',
      name: 'Couleur',
      position: 0,
      colorsEnabled: true,
      values: edges([
        { id: '/values/2', label: 'Vert', position: 1, color: '#1a7f37' },
        { id: '/values/1', label: 'Rouge', position: 0, color: null },
      ]),
    },
  ]),
  instances: {
    totalCount: 3,
    ...edges([
      {
        id: '/instances/1',
        serialNumber: 'TS-1',
        status: 'available',
        purchasePriceInCents: 1250,
        acquiredAt: '2026-09-01T00:00:00+00:00',
        maintenance: { condition: 'good', notes: 'ok' },
        variantValues: edges([tag('Couleur', 'Rouge'), tag('Taille', 'S')]),
      },
      {
        id: '/instances/2',
        serialNumber: null,
        status: 'MAINTENANCE',
        variantValues: edges([tag('Couleur', 'Vert'), tag('Taille', 'S')]),
      },
      {
        id: '/instances/3',
        status: 'active',
        deletable: false,
        bookingUsageCount: 2,
        variantValues: edges([tag('Couleur', 'Vert'), tag('Taille', 'S')]),
      },
    ]),
  },
}

describe('savedMaterialFormDrafts', () => {
  it('rebuilds the variant axes with their ids and colours, in position order', () => {
    expect(savedMaterialFormDrafts(saved).variantAxes).toEqual([
      {
        axisId: '/axes/1',
        name: 'Couleur',
        colorsEnabled: true,
        values: [
          { valueId: '/values/1', label: 'Rouge', color: null },
          { valueId: '/values/2', label: 'Vert', color: '#1a7f37' },
        ],
      },
      {
        axisId: '/axes/2',
        name: 'Taille',
        colorsEnabled: false,
        values: [{ valueId: '/values/3', label: 'S', color: null }],
      },
    ])
  })

  it('counts the stock per combination from the saved units', () => {
    expect(savedMaterialFormDrafts(saved).variantStock).toEqual({
      [combinationKey(['Rouge', 'S'])]: 1,
      [combinationKey(['Vert', 'S'])]: 2,
    })
  })

  it('rebuilds the units with their ids and tags, and the unit count', () => {
    const drafts = savedMaterialFormDrafts(saved)
    expect(drafts.stockQuantity).toBe(3)
    expect(drafts.instancesDraft.map((unit) => unit.id)).toEqual([
      '/instances/1',
      '/instances/2',
      '/instances/3',
    ])
    expect(drafts.instancesDraft[1].variantTags).toEqual({
      Couleur: 'Vert',
      Taille: 'S',
    })
  })

  it('handles a material without variants nor units', () => {
    expect(savedMaterialFormDrafts({ slug: 'x' })).toEqual({
      variantAxes: [],
      variantStock: {},
      instancesDraft: [],
      stockQuantity: 0,
    })
  })
})

describe('instanceDraftsFromMaterial', () => {
  it('maps the unit fields to the form shape', () => {
    const [first, second, third] = instanceDraftsFromMaterial(saved)
    expect(first).toMatchObject({
      serialNumber: 'TS-1',
      status: 'active',
      purchasePrice: '12.5',
      acquiredAt: '2026-09-01',
      condition: 'good',
      maintenanceNotes: 'ok',
      deletable: true,
      bookingUsageCount: 0,
    })
    // A unit without serial number gets the slug-based default.
    expect(second).toMatchObject({
      serialNumber: 't-shirt-demo-2',
      status: 'maintenance',
    })
    expect(third).toMatchObject({ deletable: false, bookingUsageCount: 2 })
  })
})
