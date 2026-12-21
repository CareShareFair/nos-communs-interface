import { screen } from '@testing-library/react'
import React from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

const mockUseQuery = vi.fn()

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useQuery: (...args: unknown[]) => mockUseQuery(...args),
  }
})

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key} ${JSON.stringify(params)}` : key,
  }),
}))

// The links lead to the v2 search: only for a member with an active community and the flag on.
const linkGate = vi.hoisted(() => ({ newSearch: true, membershipStatus: 'ok' }))
vi.mock('@/hooks/featureFlags', () => ({
  useNewSearchFeature: () => linkGate.newSearch,
}))
vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    loading: false,
    user: {
      circleMemberships: {
        edges: [{ node: { status: linkGate.membershipStatus } }],
      },
    },
  }),
}))

import { NetworkDashboardSearchTrendsSection } from '../NetworkDashboardSearchTrendsSection'

// Chakra's color mode (next-themes) reads it; jsdom has none.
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

const answer = (overrides: Record<string, unknown> = {}) => ({
  data: {
    savedSearchTrends: {
      __typename: 'SavedSearchTrends',
      id: 'saved-search-trends:network:uuid:90:10',
      trendsJson: JSON.stringify([
        {
          term: 'betonniere',
          searches: 20,
          members: 15,
          fullname: 'Bob Dupont',
          userId: '/users/0190',
        },
      ]),
      categoriesJson: '[]',
      totalSearches: 60,
      distinctMembers: 30,
      othersSearches: 40,
      minMembers: 3,
      roundedTo: 5,
      ...overrides,
    },
  },
  loading: false,
  error: undefined,
})

describe('NetworkDashboardSearchTrendsSection', () => {
  beforeEach(() => {
    mockUseQuery.mockReset()
    linkGate.newSearch = true
    linkGate.membershipStatus = 'ok'
  })

  it('asks for the trends of the network over the last 90 days', () => {
    mockUseQuery.mockReturnValue(answer())
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(mockUseQuery).toHaveBeenCalledWith(expect.anything(), {
      variables: { networkId: 'reseau-ouest', periodDays: 90 },
    })
  })

  it('lists the shared terms, linked to their search in the network', () => {
    mockUseQuery.mockReturnValue(answer())
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(screen.getByText('betonniere').closest('a')).toHaveAttribute(
      'href',
      '/pooling?q=betonniere&in=n:reseau-ouest'
    )
    expect(
      screen.getByText('communities.dashboard.searchTrends.others {"count":40}')
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'communities.dashboard.searchTrends.summary {"searches":60,"members":30}'
      )
    ).toBeInTheDocument()
  })

  it('renders no personal data', () => {
    mockUseQuery.mockReturnValue(answer())
    const { container } = render(
      <NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />
    )

    expect(container).not.toHaveTextContent('Bob Dupont')
    expect(container).not.toHaveTextContent('/users/0190')
    expect(container.querySelector('img')).toBeNull()
  })

  it('hides the other searches line when there is none', () => {
    mockUseQuery.mockReturnValue(answer({ othersSearches: 0 }))
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(
      screen.queryByText(/communities\.dashboard\.searchTrends\.others/)
    ).toBeNull()
  })

  it('says no term is shared enough yet', () => {
    mockUseQuery.mockReturnValue(answer({ trendsJson: '[]' }))
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(
      screen.getByText(
        'communities.dashboard.searchTrends.empty {"minMembers":3}'
      )
    ).toBeInTheDocument()
  })

  it('says there is not enough to show when the answer is empty', () => {
    mockUseQuery.mockReturnValue({
      data: { savedSearchTrends: null },
      loading: false,
    })
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(
      screen.getByText(
        'communities.dashboard.searchTrends.notEnough {"minMembers":3}'
      )
    ).toBeInTheDocument()
  })

  it('shows the terms as plain text while the new search is off for the viewer', () => {
    linkGate.newSearch = false
    mockUseQuery.mockReturnValue(answer())
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(screen.getByText('betonniere').closest('a')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows the terms as plain text when the viewer has no active community', () => {
    linkGate.membershipStatus = 'pending'
    mockUseQuery.mockReturnValue(answer())
    render(<NetworkDashboardSearchTrendsSection networkSlug="reseau-ouest" />)

    expect(screen.getByText('betonniere').closest('a')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
