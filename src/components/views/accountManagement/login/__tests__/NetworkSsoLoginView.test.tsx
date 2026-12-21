import { fireEvent, screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

const mockUseQuery = vi.fn()
const mockNavigate = vi.fn()
const mockSigninWithProvider = vi.fn()

// Controls the PostHog flag gating ProConnect. Default ON so the existing assertions hold; the
// flag-off case has its own test below.
const stateSsoFlagRef = { current: true }

let mockParams: { networkSlug?: string } = { networkSlug: 'vega' }
let mockFrom: string | null = null
let mockAuth: {
  user: unknown
  token: unknown
  signinWithProvider: typeof mockSigninWithProvider
} = { user: null, token: null, signinWithProvider: mockSigninWithProvider }

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return { ...actual, useQuery: () => mockUseQuery() }
})

vi.mock('@/routing', () => ({
  useParams: () => mockParams,
  useNavigate: () => mockNavigate,
  Link: ({ to, children }: { to: string; children?: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

vi.mock('nuqs', () => ({
  useQueryState: () => [mockFrom, vi.fn()],
}))

vi.mock('posthog-js/react', () => ({
  useFeatureFlagEnabled: () => stateSsoFlagRef.current,
}))

vi.mock('@/auth/useAuth', () => ({ useAuth: () => mockAuth }))
vi.mock('@/auth/ssoRedirect', () => ({
  sanitizeReturnUrl: (u: string | undefined) => u,
}))
vi.mock('@/components/atoms/Meta/Meta', () => ({ Meta: () => null }))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: Record<string, unknown>) =>
      params && 'networkName' in params ? String(params.networkName) : key,
  }),
}))

// Imported after the mocks so they take effect.

import { NetworkSsoLoginView } from '../NetworkSsoLoginView'

const OPTION = {
  idpAlias: 'network-vega-demo',
  kind: 'CustomOidc' as const,
  displayName: 'VEGA Corporate SSO',
  networkSlug: 'vega',
  networkName: 'VEGA',
  networkLogoUrl: 'http://api.test/media/images/abc',
  __typename: 'SsoLoginOption' as const,
}

beforeEach(() => {
  vi.clearAllMocks()
  // jsdom lacks matchMedia, which Chakra's color-mode/responsive code calls.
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
  mockParams = { networkSlug: 'vega' }
  mockFrom = null
  mockAuth = {
    user: null,
    token: null,
    signinWithProvider: mockSigninWithProvider,
  }
  mockUseQuery.mockReturnValue({ data: undefined, loading: false })
})

describe('NetworkSsoLoginView', () => {
  it('shows the network name and SSO button when discovery returns an option', () => {
    mockUseQuery.mockReturnValue({
      data: { byNetworkSlugSsoLoginOption: OPTION },
      loading: false,
    })

    render(<NetworkSsoLoginView />)

    // Heading + intro interpolate the network name.
    expect(screen.getAllByText('VEGA').length).toBeGreaterThan(0)
    expect(
      screen.getByRole('button', { name: /login.sso.custom.prefix/ })
    ).toBeInTheDocument()
  })

  it('clicking the SSO button starts the broker redirect with the from returnUrl', () => {
    mockFrom = '/pooling/materials/drill'
    mockUseQuery.mockReturnValue({
      data: { byNetworkSlugSsoLoginOption: OPTION },
      loading: false,
    })

    render(<NetworkSsoLoginView />)
    fireEvent.click(
      screen.getByRole('button', { name: /login.sso.custom.prefix/ })
    )

    expect(mockSigninWithProvider).toHaveBeenCalledWith('network-vega-demo', {
      returnUrl: '/pooling/materials/drill',
    })
  })

  it('renders the unavailable state when discovery returns null', () => {
    mockUseQuery.mockReturnValue({
      data: { byNetworkSlugSsoLoginOption: null },
      loading: false,
    })

    render(<NetworkSsoLoginView />)

    expect(
      screen.getByText('login.sso.dedicated.unavailableTitle')
    ).toBeInTheDocument()
    expect(screen.getByText('login.sso.networkUnavailable')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('carries ?from= on the escape link so the deep link survives', () => {
    mockFrom = '/pooling/materials/drill'
    mockUseQuery.mockReturnValue({
      data: { byNetworkSlugSsoLoginOption: OPTION },
      loading: false,
    })

    render(<NetworkSsoLoginView />)

    const link = screen.getByRole('link', {
      name: 'login.sso.dedicated.otherMethods',
    })
    expect(link).toHaveAttribute(
      'href',
      '/login?from=%2Fpooling%2Fmaterials%2Fdrill'
    )
  })

  it('redirects an already-authenticated visitor away (honoring from)', () => {
    mockFrom = '/pooling/materials/drill'
    mockAuth = {
      user: { id: '1' },
      token: 'tok',
      signinWithProvider: mockSigninWithProvider,
    }

    render(<NetworkSsoLoginView />)

    expect(mockNavigate).toHaveBeenCalledWith('/pooling/materials/drill', {
      replace: true,
    })
  })
})

it('renders the official ProConnect panel when the option kind is ProConnect', () => {
  // A collectivité must get the State-charted button on its branded page too, not the generic
  // network connector one — the shared NetworkSsoProviderPanel is what guarantees that.
  mockUseQuery.mockReturnValue({
    data: {
      byNetworkSlugSsoLoginOption: {
        ...OPTION,
        idpAlias: 'proconnect',
        kind: 'ProConnect' as const,
        displayName: 'ProConnect',
      },
    },
    loading: false,
  })

  render(<NetworkSsoLoginView />)

  expect(
    screen.getByRole('button', { name: /login.sso.connect.login/ })
  ).toBeInTheDocument()
  expect(
    screen.getByRole('link', { name: /login.sso.connect.about/ })
  ).toHaveAttribute('href', 'https://proconnect.gouv.fr/')
})

it('hides a ProConnect page behind the feature flag, falling back to the unavailable state', () => {
  // A collectivité URL must not advertise ProConnect before the integration is validated.
  stateSsoFlagRef.current = false
  mockUseQuery.mockReturnValue({
    data: {
      byNetworkSlugSsoLoginOption: {
        ...OPTION,
        idpAlias: 'proconnect',
        kind: 'ProConnect' as const,
        displayName: 'ProConnect',
      },
    },
    loading: false,
  })

  render(<NetworkSsoLoginView />)

  expect(screen.queryByText(/ProConnect/)).not.toBeInTheDocument()
  expect(
    screen.getByText('login.sso.dedicated.unavailableTitle')
  ).toBeInTheDocument()
  stateSsoFlagRef.current = true
})
