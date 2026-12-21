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

import { CommunityDashboardSearchTrendsSection } from '../CommunityDashboardSearchTrendsSection'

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
      id: 'saved-search-trends:circle:uuid:90:10',
      trendsJson: JSON.stringify([
        // Extra fields are never rendered, whatever the API sends.
        {
          term: 'perceuse',
          searches: 15,
          members: 10,
          user: 'Alice Martin',
          email: 'alice@example.org',
        },
        { term: 'remorque', searches: 5, members: 5 },
      ]),
      categoriesJson: JSON.stringify([
        {
          categoryId: 'cat-1',
          slug: 'outillage',
          label: 'Outillage',
          searches: 10,
          members: 5,
        },
      ]),
      totalSearches: 45,
      distinctMembers: 20,
      othersSearches: 25,
      minMembers: 3,
      roundedTo: 5,
      ...overrides,
    },
  },
  loading: false,
  error: undefined,
})

describe('CommunityDashboardSearchTrendsSection', () => {
  beforeEach(() => {
    mockUseQuery.mockReset()
    linkGate.newSearch = true
    linkGate.membershipStatus = 'ok'
  })

  it('asks for the trends of the community over the last 90 days', () => {
    mockUseQuery.mockReturnValue(answer())
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(mockUseQuery).toHaveBeenCalledWith(expect.anything(), {
      variables: { circleId: 'atelier', periodDays: 90 },
    })
  })

  it('lists the shared terms, linked to their search in the community', () => {
    mockUseQuery.mockReturnValue(answer())
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(
      screen.getByText('communities.dashboard.searchTrends.title')
    ).toBeInTheDocument()
    const term = screen.getByText('perceuse')
    expect(term.closest('a')).toHaveAttribute(
      'href',
      '/pooling?q=perceuse&in=c:atelier'
    )
    expect(screen.getByText('remorque')).toBeInTheDocument()
    expect(
      screen.getByText(
        /communities\.dashboard\.searchTrends\.members \{"count":10\}/
      )
    ).toBeInTheDocument()
    expect(screen.getByText(/Outillage/).closest('a')).toHaveAttribute(
      'href',
      '/pooling?in=c:atelier&cat=outillage'
    )
  })

  it('tells how many other searches are not listed', () => {
    mockUseQuery.mockReturnValue(answer())
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(
      screen.getByText('communities.dashboard.searchTrends.others {"count":25}')
    ).toBeInTheDocument()
  })

  it('renders no personal data', () => {
    mockUseQuery.mockReturnValue(answer())
    const { container } = render(
      <CommunityDashboardSearchTrendsSection circleSlug="atelier" />
    )

    expect(container).not.toHaveTextContent('Alice Martin')
    expect(container).not.toHaveTextContent('alice@example.org')
    expect(container.querySelector('img')).toBeNull()
  })

  it('says no term is shared enough yet', () => {
    mockUseQuery.mockReturnValue(
      answer({ trendsJson: '[]', categoriesJson: '[]', othersSearches: 45 })
    )
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(
      screen.getByText(
        'communities.dashboard.searchTrends.empty {"minMembers":3}'
      )
    ).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('says there is not enough to show when the counts are masked', () => {
    mockUseQuery.mockReturnValue(
      answer({
        trendsJson: '[]',
        categoriesJson: '[]',
        totalSearches: null,
        distinctMembers: null,
        othersSearches: null,
      })
    )
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(
      screen.getByText(
        'communities.dashboard.searchTrends.notEnough {"minMembers":3}'
      )
    ).toBeInTheDocument()
  })

  it('shows a skeleton while loading and a discreet message on error', () => {
    mockUseQuery.mockReturnValue({ data: undefined, loading: true })
    const { unmount } = render(
      <CommunityDashboardSearchTrendsSection circleSlug="atelier" />
    )
    expect(screen.getByTestId('search-trends-loading')).toBeInTheDocument()
    unmount()

    mockUseQuery.mockReturnValue({
      data: undefined,
      loading: false,
      error: new Error('Access Denied.'),
    })
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)
    expect(
      screen.getByText('communities.dashboard.searchTrends.error')
    ).toBeInTheDocument()
  })

  it('shows the terms as plain text while the new search is off for the viewer', () => {
    linkGate.newSearch = false
    mockUseQuery.mockReturnValue(answer())
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(screen.getByText('perceuse').closest('a')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows the terms as plain text when the viewer has no active community', () => {
    linkGate.membershipStatus = 'pending'
    mockUseQuery.mockReturnValue(answer())
    render(<CommunityDashboardSearchTrendsSection circleSlug="atelier" />)

    expect(screen.getByText('perceuse').closest('a')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
