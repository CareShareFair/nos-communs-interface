import { act, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { render as customRender } from '@/test-utils'

// Stable spies across renders: the app's `@/routing` `useNavigate()` calls
// `router.replace()` / `router.push()` under the hood, so we assert directly
// on these instead of the login form's own `navigate` reference.
const { pushMock, replaceMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
}))

// A single stable object (unlike the real next/navigation mock in
// vitest.setup.ts, which returns a fresh object per call): `@/routing`'s
// `useNavigate()` memoizes on the `router` reference, so an unstable mock
// would make the redirect effect re-fire on every unrelated re-render (e.g.
// next-themes resolving the theme after mount) and inflate the call count
// with harmless duplicates, unlike production where next/navigation's router
// object is a stable singleton.
const stableRouter = {
  push: pushMock,
  replace: replaceMock,
  back: vi.fn(),
  forward: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
}

vi.mock('next/navigation', () => ({
  useRouter: () => stableRouter,
  usePathname: () => '/login',
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

// `?from=` as decoded by nuqs's useQueryState; overridden per test.
let mockFromParam: string | null = null
vi.mock('nuqs', () => ({
  useQueryState: () => [mockFromParam, vi.fn()],
}))

// Stable references (see the `stableRouter` comment above for why): the
// login form's redirect effect depends on `i18n` and `auth.user`, so a mock
// that recreates these objects on every call would make the effect re-fire
// on any unrelated re-render (e.g. next-themes resolving the theme after
// mount) — same class of test artifact, not something to route around with a
// looser assertion.
const stableI18n = { changeLanguage: vi.fn() }
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: stableI18n }),
  Trans: ({ children }: { children?: React.ReactNode }) => children,
  // `@/translations` (pulled in transitively via serviceReachabilityMonitor)
  // registers this plugin with the real i18next instance at import time.
  initReactI18next: { type: '3rdParty', init: () => {} },
}))

const stableUser = { id: 'user-1', settings: null }
vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    loading: false,
    // A logged-in user with a token is exactly the state that fires the
    // post-login redirect effect under test.
    user: stableUser,
    token: 'test-token',
    signinWithPassword: vi.fn(),
    signinWithProvider: vi.fn(),
  }),
}))

vi.mock('@/apollo/main/client', () => ({
  client: { clearStore: vi.fn() },
}))

// `useSsoEmailDiscovery` (used by the login form to suggest network SSO)
// queries via `useLazyQuery` directly; stub it so no idp suggestion renders.
vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useLazyQuery: () => [vi.fn(), { loading: false }],
  }
})

import { LoginForm } from './loginForm'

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

afterEach(() => {
  vi.clearAllMocks()
  mockFromParam = null
})

describe('LoginForm post-login redirect', () => {
  it('does not redirect cross-origin when `?from=` is a malicious absolute URL', async () => {
    mockFromParam = 'https://evil.com'

    await act(async () => {
      customRender(<LoginForm />)
    })

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1)
    })
    // Falls back to the default destination instead of following the
    // attacker-controlled `from` value.
    expect(replaceMock).toHaveBeenCalledWith('/pooling')
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('does not redirect cross-origin when `?from=` is protocol-relative (//host)', async () => {
    mockFromParam = '//evil.com'

    await act(async () => {
      customRender(<LoginForm />)
    })

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1)
    })
    expect(replaceMock).toHaveBeenCalledWith('/pooling')
  })

  it('still redirects to a safe internal `?from=` path after login', async () => {
    mockFromParam = '/circles/42'

    await act(async () => {
      customRender(<LoginForm />)
    })

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledTimes(1)
    })
    expect(replaceMock).toHaveBeenCalledWith('/circles/42')
  })
})
