import { waitFor } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

// Mocks
vi.mock('react-i18next', async () => {
  const original =
    await vi.importActual<typeof import('react-i18next')>('react-i18next')
  return {
    ...original,
    useTranslation: () => ({
      t: (k: any) => k,
      i18n: { resolvedLanguage: 'fr', language: 'fr' },
    }),
  }
})

const mockSwitchContext = vi.fn()
vi.mock('@/hooks/useSwitchContext', () => ({
  useSwitchContext: () => ({ switchContext: mockSwitchContext }),
}))

// Mock useQuery from apollo to return circle data
const mockUseQueryResult = {
  data: {
    circle: {
      id: '/circles/test',
      slug: 'test',
      name: 'Test Community',
    },
  },
  error: undefined,
}

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useQuery: () => mockUseQueryResult,
    useMutation: () => [vi.fn()],
  }
})

vi.mock('@/graphql/api/generated', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/graphql/api/generated')>()
  return {
    ...actual,
    CommunityDashboardViewDocument: {},
  }
})

// Provide a stable slug param + loader data for the dashboard.
vi.mock('@/routing', async () => {
  const actual = await vi.importActual<typeof import('@/routing')>('@/routing')
  return {
    ...actual,
    useParams: () => ({ slug: 'test' }),
    useRouteLoaderData: () => ({ kind: 'community' as const, slug: 'test' }),
    generatePath: (pattern: string, params?: Record<string, string>) =>
      pattern.replace(':slug', params?.slug ?? 'test'),
  }
})

vi.mock(
  '@/components/views/circles/my/CommunityDashboardBookingsSection',
  () => ({
    CommunityDashboardBookingsProvider: ({
      children,
    }: {
      children: React.ReactNode
    }) => <>{children}</>,
    CommunityDashboardBookingsSection: () => null,
    CommunityDashboardPeriodSelector: () => null,
    useBookingPeriod: () => ({
      period: 'thisWeek' as const,
      customStart: '',
      customEnd: '',
      setPeriod: vi.fn(),
      setCustomStart: vi.fn(),
      setCustomEnd: vi.fn(),
    }),
  })
)

vi.mock('@/components/views/circles/my/CommunityDashboardFleetSection', () => ({
  CommunityDashboardFleetSection: () => null,
}))

vi.mock(
  '@/components/views/circles/my/CommunityDashboardSearchTrendsSection',
  () => ({
    CommunityDashboardSearchTrendsSection: () => null,
  })
)

vi.mock('@/components/views/circles/my/CommunityDashboardStats', () => ({
  CommunityDashboardStats: () => null,
}))

import { CommunityProvider } from '@/contexts/Circles/CommunityContext'

import { CommunityDashboard } from '../CommunityDashboardView'

beforeAll(() => {
  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null
    readonly rootMargin = ''
    readonly thresholds = []

    disconnect = vi.fn()
    observe = vi.fn()
    takeRecords = vi.fn(() => [])
    unobserve = vi.fn()
  }

  Object.defineProperty(window, 'IntersectionObserver', {
    writable: true,
    value: MockIntersectionObserver,
  })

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

describe('CommunityDashboard', () => {
  beforeEach(() => {
    mockSwitchContext.mockClear()
  })

  it('calls switchContext when circle data is loaded', async () => {
    render(
      <CommunityProvider>
        <CommunityDashboard />
      </CommunityProvider>
    )

    await waitFor(() => {
      expect(mockSwitchContext).toHaveBeenCalledWith(
        '/circles/test',
        'Test Community'
      )
    })
  })
})
