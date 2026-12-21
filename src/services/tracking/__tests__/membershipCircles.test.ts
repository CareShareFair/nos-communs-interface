import { describe, expect, it } from 'vitest'

import { membershipCircles } from '../membershipCircles'

describe('membershipCircles', () => {
  it('skips the memberships the API returned without a node or a circle', () => {
    const circles = membershipCircles({
      circleMemberships: {
        edges: [
          { node: { circle: { name: 'Amicale' } } },
          { node: null },
          null,
          { node: { circle: null } },
        ],
      },
    })
    expect(circles.map((circle) => circle.name)).toEqual(['Amicale'])
  })

  it('returns nothing without memberships', () => {
    expect(membershipCircles({ circleMemberships: null })).toEqual([])
  })
})
