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
      if (key === 'networks.leaderboard.position.first') {
        return '1st place'
      }
      if (key === 'networks.leaderboard.position.second') {
        return '2nd place'
      }
      if (key === 'networks.leaderboard.position.third') {
        return '3rd place'
      }
      if (key === 'networks.leaderboard.breakdownLabels.rc') {
        return `RC ${params?.count}`
      }
      if (key === 'networks.leaderboard.breakdownLabels.alerts') {
        return `ALERTS ${params?.count}`
      }
      if (key === 'networks.leaderboard.breakdownLabels.equipment') {
        return `EQ ${params?.count}`
      }
      if (key === 'networks.leaderboard.breakdownLabels.options') {
        return `OPT ${params?.count}`
      }
      if (key === 'networks.leaderboard.breakdownLabels.requests') {
        return `REQ ${params?.count}`
      }
      if (key === 'networks.leaderboard.breakdownLabels.confirmedOrFinished') {
        return `CONF ${params?.count}`
      }
      return key
    },
  }),
}))

vi.mock('@/contexts/PeriodFilterContext', () => ({
  usePeriodFilter: () => ({
    getCurrentPeriodRange: () => ({
      start: { toISOString: () => '2026-04-01T00:00:00.000Z' },
      end: { toISOString: () => '2026-04-30T23:59:59.000Z' },
    }),
  }),
}))

import { NetworkCommunityLeaderboardWidget } from '../NetworkCommunityLeaderboardWidget'

describe('NetworkCommunityLeaderboardWidget', () => {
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

  it('renders empty state when there are no leaderboard rows', () => {
    mockUseQuery.mockReturnValue({
      loading: false,
      data: {
        networkCommunityLeaderboard: {
          id: 'current',
          totalCount: 0,
          itemsJson: '[]',
        },
      },
    })

    render(<NetworkCommunityLeaderboardWidget />)

    expect(
      screen.getByText(
        'networks.dashboard.communityLeaderboard.emptyNoActivity'
      )
    ).toBeInTheDocument()
  })

  it('renders top rows and score breakdown', () => {
    mockUseQuery.mockReturnValue({
      loading: false,
      data: {
        networkCommunityLeaderboard: {
          id: 'current',
          totalCount: 2,
          itemsJson: JSON.stringify([
            {
              circleId: 'circle-1',
              circleName: 'Atelier Nord',
              rcCount: 2,
              alertsCount: 1,
              equipmentCount: 3,
              optionsCount: 2,
              requestsCount: 4,
              confirmedOrFinishedCount: 2,
              score: 24,
            },
            {
              circleId: 'circle-2',
              circleName: 'Collectif Sud',
              rcCount: 1,
              alertsCount: 0,
              equipmentCount: 1,
              optionsCount: 1,
              requestsCount: 1,
              confirmedOrFinishedCount: 0,
              score: 6.5,
            },
          ]),
        },
      },
    })

    render(<NetworkCommunityLeaderboardWidget />)

    expect(screen.getByText('Atelier Nord')).toBeInTheDocument()
    expect(screen.getByText('Collectif Sud')).toBeInTheDocument()
    expect(screen.getByText('1st place')).toBeInTheDocument()
    expect(screen.getByText('24 pts')).toBeInTheDocument()
    expect(
      screen.getByText('RC 2 · ALERTS 1 · EQ 3 · OPT 2 · REQ 4 · CONF 2')
    ).toBeInTheDocument()
  })
})
