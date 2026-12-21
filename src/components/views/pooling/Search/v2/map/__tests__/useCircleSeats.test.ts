import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { useCircleSeats } from '../useCircleSeats'

const env = vi.hoisted(() => ({ tenant: false }))

vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isTenantHost: () => env.tenant,
}))
vi.mock('@/contexts/BrandingContext', () => ({
  useBranding: () =>
    env.tenant ? { networkSlug: 'gle', networkName: 'Grand Lyon' } : null,
}))

const circle = (slug: string, networks: string[]) => ({
  node: {
    id: `/circle_memberships/${slug}`,
    circle: {
      id: `/circles/${slug}`,
      slug,
      name: slug,
      latitude: '45.76',
      longitude: '4.83',
      logo: null,
      networks: {
        edges: networks.map((network) => ({
          node: { id: `/networks/${network}`, slug: network },
        })),
      },
    },
  },
})

vi.mock('@apollo/client/react', () => ({
  useQuery: () => ({
    data: {
      currentUser: {
        id: '/users/me',
        circleMemberships: {
          edges: [
            circle('lyon-1', ['gle']),
            circle('nantes', ['vega']),
            circle('both', ['vega', 'gle']),
            circle('alone', []),
          ],
        },
      },
    },
  }),
}))

const slugs = () =>
  renderHook(() => useCircleSeats()).result.current.map((seat) => seat.slug)

describe('useCircleSeats', () => {
  beforeEach(() => {
    env.tenant = false
  })

  it('places the seats of all my communities on the shared platform', () => {
    expect(slugs()).toEqual(['lyon-1', 'nantes', 'both', 'alone'])
  })

  it('places only the communities of the space on a dedicated space, as "where" offers them', () => {
    env.tenant = true

    expect(slugs()).toEqual(['lyon-1', 'both'])
  })
})
