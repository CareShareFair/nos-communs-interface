import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

const mockUseQuery = vi.fn()

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useQuery: () => mockUseQuery(),
  }
})

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) => {
      if (key === 'networks.leaderboard.points') {
        return `${params?.score} pts`
      }
      if (key === 'networks.leaderboard.breakdownLabels.equipment') {
        return `EQ ${params?.count}`
      }
      if (key === 'networks.leaderboard.breakdownLabels.requests') {
        return `REQ ${params?.count}`
      }
      if (key === 'networks.leaderboard.position.first') {
        return '1st place'
      }
      return key
    },
  }),
}))

import { NetworkMemberLeaderboardCard } from '../NetworkMemberLeaderboardCard'

const TWO_MEMBERS = JSON.stringify([
  {
    userId: 'user-1',
    userFullname: 'Alexandre Lemoine',
    userAvatarUrl: null,
    equipmentCount: 3,
    requestsCount: 4,
    score: 18,
  },
  {
    userId: 'user-2',
    userFullname: 'Camille Roux',
    userAvatarUrl: null,
    equipmentCount: 1,
    requestsCount: 0,
    score: 2,
  },
])

describe('NetworkMemberLeaderboardCard', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
  })

  beforeEach(() => {
    mockUseQuery.mockReset()
  })

  it('renders the ranked members, their score and what earned it', () => {
    mockUseQuery.mockReturnValue({
      loading: false,
      data: {
        networkMemberLeaderboard: {
          id: 'current',
          totalCount: 2,
          itemsJson: TWO_MEMBERS,
        },
      },
    })

    render(<NetworkMemberLeaderboardCard />)

    expect(screen.getByText('Alexandre Lemoine')).toBeInTheDocument()
    expect(screen.getByText('Camille Roux')).toBeInTheDocument()
    expect(screen.getByText('18 pts')).toBeInTheDocument()
    expect(screen.getByText('EQ 3 · REQ 4')).toBeInTheDocument()
    // The rank is conveyed by a coloured medal, so its meaning has to be labelled.
    expect(screen.getByLabelText('1st place')).toBeInTheDocument()
  })

  it('shows the empty state when nobody was active', () => {
    mockUseQuery.mockReturnValue({
      loading: false,
      data: {
        networkMemberLeaderboard: {
          id: 'current',
          totalCount: 0,
          itemsJson: '[]',
        },
      },
    })

    render(<NetworkMemberLeaderboardCard />)

    expect(
      screen.getByText('networks.members.leaderboard.emptyNoActivity')
    ).toBeInTheDocument()
  })

  it('treats an all-zero payload as no activity rather than a podium', () => {
    mockUseQuery.mockReturnValue({
      loading: false,
      data: {
        networkMemberLeaderboard: {
          id: 'current',
          totalCount: 1,
          itemsJson: JSON.stringify([
            { userId: 'user-1', userFullname: 'Sans activité', score: 0 },
          ]),
        },
      },
    })

    render(<NetworkMemberLeaderboardCard />)

    expect(
      screen.getByText('networks.members.leaderboard.emptyNoActivity')
    ).toBeInTheDocument()
    expect(screen.queryByText('Sans activité')).not.toBeInTheDocument()
  })

  it('survives a malformed payload instead of breaking the members page', () => {
    mockUseQuery.mockReturnValue({
      loading: false,
      data: {
        networkMemberLeaderboard: {
          id: 'current',
          totalCount: 3,
          itemsJson: '{not json',
        },
      },
    })

    render(<NetworkMemberLeaderboardCard />)

    expect(
      screen.getByText('networks.members.leaderboard.emptyNoActivity')
    ).toBeInTheDocument()
  })
})
