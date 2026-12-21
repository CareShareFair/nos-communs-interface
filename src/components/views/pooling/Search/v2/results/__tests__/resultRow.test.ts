import { describe, expect, it } from 'vitest'

import {
  accessVia,
  countedUnits,
  resultBadge,
  viewerRelationOf,
} from '../resultRow'

const owner = { slug: 'qcr', name: 'Quartier Croix-Rousse' }
type Hit = Parameters<typeof resultBadge>[0]

const hit = (overrides: Record<string, unknown> = {}): Hit =>
  ({
    viewerRelation: 'none',
    accessCircleSlug: 'crp',
    accessCircleName: 'Croix-Rousse Partage',
    userActionAvailables: ['book'],
    mainOwnershipUser: null,
    mainOwnershipCircle: owner,
    ...overrides,
  }) as unknown as Hit

describe('resultBadge', () => {
  it('puts "yours" first, then "co-managed", even through another circle', () => {
    expect(resultBadge(hit({ viewerRelation: 'own' }), null, null)).toEqual({
      kind: 'own',
    })
    expect(
      resultBadge(hit({ viewerRelation: 'coManaged' }), null, null)
    ).toEqual({ kind: 'coManaged' })
  })

  it('has no badge over the picture when it comes through another circle', () => {
    // The "via {circle}" line under the name tells it (COM-284).
    expect(resultBadge(hit(), null, 'Quartier')).toBeNull()
  })

  it('names the owning community when access comes through it', () => {
    const own = hit({ accessCircleSlug: 'qcr', accessCircleName: owner.name })

    expect(resultBadge(own, null, 'Quartier')).toEqual({
      kind: 'community',
      name: 'Quartier',
    })
    expect(resultBadge(own, null, null)).toEqual({
      kind: 'community',
      name: owner.name,
    })
  })

  it('names the owning community when the global pricing is retained', () => {
    expect(
      resultBadge(
        hit({ accessCircleSlug: null, accessCircleName: null }),
        null,
        'Quartier'
      )
    ).toEqual({ kind: 'community', name: 'Quartier' })
  })

  it('has no badge for a person when access is not through a circle', () => {
    expect(
      resultBadge(
        hit({
          accessCircleSlug: null,
          accessCircleName: null,
          mainOwnershipCircle: null,
          mainOwnershipUser: { slug: 'thomas' },
        }),
        null,
        null
      )
    ).toBeNull()
  })
})

describe('viewerRelationOf', () => {
  it('reads the relation of the search hit', () => {
    expect(viewerRelationOf(hit({ viewerRelation: 'coManaged' }), null)).toBe(
      'coManaged'
    )
  })

  it('falls back to ownership outside a search (no relation on the hit)', () => {
    const user = {
      slug: 'camille',
      circleMemberships: {
        edges: [{ node: { status: 'ok', circle: { slug: 'qcr' } } }],
      },
    } as never
    const legacy = hit({ viewerRelation: null })

    expect(viewerRelationOf(legacy, user)).toBe('none')
    expect(
      viewerRelationOf({ ...legacy, userActionAvailables: ['edit'] }, user)
    ).toBe('own')
  })
})

describe('accessVia', () => {
  it('names the circle of the retained pricing when it is not the owner', () => {
    expect(accessVia(hit())).toBe('Croix-Rousse Partage')
    expect(accessVia(hit({ accessCircleName: '  ' }))).toBeNull()
    expect(
      accessVia(hit({ accessCircleSlug: 'qcr', accessCircleName: owner.name }))
    ).toBeNull()
    expect(
      accessVia(hit({ accessCircleSlug: null, accessCircleName: null }))
    ).toBeNull()
  })
})

describe('countedUnits', () => {
  it('counts the units only with unit management and more than one', () => {
    expect(countedUnits(true, 12)).toBe(12)
    expect(countedUnits(true, 2)).toBe(2)
  })

  it('tells nothing for a single unit, without unit management or unknown', () => {
    expect(countedUnits(true, 1)).toBeNull()
    expect(countedUnits(true, 0)).toBeNull()
    expect(countedUnits(false, 12)).toBeNull()
    expect(countedUnits(null, 12)).toBeNull()
    expect(countedUnits(true, null)).toBeNull()
    expect(countedUnits(true, undefined)).toBeNull()
  })
})
