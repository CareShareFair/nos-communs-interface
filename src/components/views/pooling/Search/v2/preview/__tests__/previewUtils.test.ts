import { describe, expect, it } from 'vitest'

import {
  dayAvailability,
  parsePricingPeriods,
  pickupPlaces,
  previewCta,
  type PreviewMaterial,
  previewStock,
  toMatrixAxes,
  variantStockByLabels,
} from '../previewUtils'

const rights = (
  actions: string[],
  mainOwner: string,
  coOwners: string[] = []
) =>
  ({
    userActionAvailables: actions,
    mainOwnership: { ownerIRI: mainOwner },
    ownerships: [mainOwner, ...coOwners].map((ownerIRI) => ({ ownerIRI })),
  }) as unknown as PreviewMaterial

const me = { userIri: '/users/camille', contextIri: '/users/camille' }
const forLvc = {
  userIri: '/users/camille',
  contextIri: '/circles/lvc',
  forCircleName: 'Lyon Vélo Club',
}

describe('previewCta', () => {
  it('lets me manage my own material', () => {
    expect(
      previewCta(rights(['edit', 'borrow'], '/users/camille'), {
        ...me,
        forCircleName: null,
      })
    ).toEqual({ kind: 'manage' })
  })

  it('never offers to borrow my own material, even without the edit right', () => {
    expect(
      previewCta(rights(['borrow'], '/users/camille'), {
        ...me,
        forCircleName: null,
      })
    ).toEqual({ kind: 'none' })
  })

  it('books for myself or for the circle searched for', () => {
    const material = rights(['borrow'], '/users/marion')
    expect(previewCta(material, { ...me, forCircleName: null })).toEqual({
      kind: 'book',
    })
    expect(previewCta(material, forLvc)).toEqual({
      kind: 'bookFor',
      circleName: 'Lyon Vélo Club',
    })
  })

  it('manages as the owning circle and books as a co-owning one', () => {
    expect(
      previewCta(rights(['edit', 'borrow'], '/circles/lvc'), forLvc)
    ).toEqual({ kind: 'manage' })
    expect(
      previewCta(rights(['borrow'], '/circles/qcr', ['/circles/lvc']), forLvc)
    ).toEqual({ kind: 'bookCoManaged' })
  })

  it('offers nothing when the context may not borrow', () => {
    expect(
      previewCta(rights([], '/users/marion'), { ...me, forCircleName: null })
    ).toEqual({ kind: 'none' })
  })
})

describe('pickupPlaces', () => {
  const owner = (circle: boolean) =>
    ({
      mainOwnershipCircle: circle ? { city: 'Villeurbanne' } : null,
      mainOwnershipUser: circle ? null : { city: 'Lyon' },
    }) as unknown as PreviewMaterial

  it('groups the units by place, the busiest first', () => {
    const places = pickupPlaces(owner(true), [
      { city: 'Lyon', postalCode: '69001', address: '1 rue A' },
      { city: 'Villeurbanne', postalCode: '69100', address: '2 rue B' },
      { city: 'Villeurbanne', postalCode: '69100', address: '2 rue B' },
    ])
    expect(
      places.map(({ city, detail, count }) => [city, detail, count])
    ).toEqual([
      ['Villeurbanne', '2 rue B, 69100', 2],
      ['Lyon', '1 rue A, 69001', 1],
    ])
  })

  it("keeps a person's street address private", () => {
    expect(
      pickupPlaces(owner(false), [
        { city: 'Lyon', postalCode: '69004', address: '3 rue privée' },
      ])[0].detail
    ).toBe('69004')
  })

  it("keeps apart two places of a person's units in one town, as the map pins them", () => {
    const home = { city: 'Gétigné', postalCode: '44190', latitude: 47.07991 }
    const places = pickupPlaces(owner(false), [
      ...Array(2).fill({ ...home, address: '19 Le Bois', longitude: -1.24584 }),
      { ...home, address: '6 rue des Mimosas', longitude: -1.25387 },
    ])

    expect(
      places.map(({ city, detail, count }) => [city, detail, count])
    ).toEqual([
      ['Gétigné', '44190', 2],
      ['Gétigné', '44190', 1],
    ])
  })

  it("falls back to the owner's town", () => {
    expect(pickupPlaces(owner(true), [{ city: null }])).toEqual([
      { key: 'owner', city: 'Villeurbanne', detail: null, count: 0 },
    ])
  })
})

describe('previewStock', () => {
  it('counts the active units, one without unit management', () => {
    expect(
      previewStock({
        instanceManagementEnabled: true,
        instances: { totalCount: 24 },
      } as PreviewMaterial)
    ).toBe(24)
    expect(
      previewStock({
        instanceManagementEnabled: false,
        instances: { totalCount: 24 },
      } as PreviewMaterial)
    ).toBe(1)
  })
})

describe('dayAvailability', () => {
  it('subtracts the booked quantity per day, the return day staying free', () => {
    const availability = dayAvailability(
      [
        {
          requestedQuantity: 3,
          periods: [
            {
              startDate: '2026-06-14T00:00:00',
              endDate: '2026-06-16T00:00:00',
              periodType: 'DAY',
            },
          ],
        },
        {
          requestedQuantity: 2,
          periods: [],
          startDate: '2026-06-15',
          endDate: '2026-06-15',
        },
      ] as never,
      5
    )
    expect(Object.fromEntries(availability)).toEqual({
      '2026-06-14': { available: 2, total: 5 },
      '2026-06-15': { available: 0, total: 5 },
    })
  })
})

describe('parsePricingPeriods', () => {
  it('reads the JSON string of the API and ignores garbage', () => {
    expect(
      parsePricingPeriods(
        '[{"periodType":"DAY","priceInEuros":2,"enabled":true}]'
      )
    ).toEqual([
      {
        periodType: 'day',
        priceInCents: null,
        priceInEuros: 2,
        enabled: true,
      },
    ])
    expect(parsePricingPeriods('not json')).toEqual([])
  })
})

describe('variant stock matrix', () => {
  const axes = [
    {
      id: '/variant_axes/couleur',
      name: 'Couleur',
      colorsEnabled: true,
      values: [
        { id: 'jaune', label: 'Jaune', color: '#ffd400' },
        { id: 'rouge', label: 'Rouge', color: '#e00000' },
      ],
    },
    {
      id: '/variant_axes/taille',
      name: 'Taille',
      values: [
        { id: 'm', label: 'M' },
        { id: 'l', label: 'L' },
      ],
    },
  ]
  const combination = (valueIds: string[], stock: number) => ({
    key: [...valueIds].sort().join('|'),
    valueIds,
    labels: [],
    stock,
    available: null,
  })

  it('lays the axes out as the form matrix does', () => {
    expect(toMatrixAxes(axes)[0]).toEqual({
      axisId: '/variant_axes/couleur',
      name: 'Couleur',
      colorsEnabled: true,
      values: [
        { valueId: 'jaune', label: 'Jaune', color: '#ffd400' },
        { valueId: 'rouge', label: 'Rouge', color: '#e00000' },
      ],
    })
  })

  it('keys the stock by labels in axis order, whatever the order of the ids', () => {
    expect(
      variantStockByLabels(axes, [
        combination(['m', 'jaune'], 4),
        combination(['rouge', 'l'], 2),
        // A value no longer offered: left out.
        combination(['vert', 'm'], 9),
      ])
    ).toEqual({
      'jaune\u001fm': 4,
      'rouge\u001fl': 2,
    })
  })
})
