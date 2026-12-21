import { fireEvent, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

const {
  stableRouter,
  discoverMock,
  discoveryStateRef,
  signinWithProviderMock,
  signinWithPasswordMock,
  stateSsoFlagRef,
  microsoftFlagRef,
  googleAliasRef,
  microsoftAliasRef,
  lastMethodRef,
} = vi.hoisted(() => ({
  // One stable object: useNavigate() memoizes on the router reference, so a fresh mock per
  // render would re-trigger the post-login redirect effect on every re-render.
  stableRouter: { navigate: vi.fn() },
  discoverMock: vi.fn(),
  discoveryStateRef: { current: null as unknown },
  signinWithProviderMock: vi.fn(),
  signinWithPasswordMock: vi.fn(),
  // PostHog flag gating ProConnect/FranceConnect: ON by default here, the dedicated block
  // below flips it.
  stateSsoFlagRef: { current: true },
  // Microsoft 365 flag: OFF by default, mirroring production (created disabled).
  microsoftFlagRef: { current: false },
  // Env aliases, controlled per test instead of leaking whatever front/.env contains.
  googleAliasRef: { current: 'google' as string | null },
  microsoftAliasRef: { current: null as string | null },
  lastMethodRef: { current: null as unknown },
}))

vi.mock('@/routing', () => ({
  useNavigate: () => stableRouter.navigate,
  Link: ({ to, children }: { to: string; children?: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

vi.mock('nuqs', () => ({ useQueryState: () => [null, vi.fn()] }))

vi.mock('posthog-js/react', () => ({
  useFeatureFlagEnabled: (flag: string) =>
    flag === 'sso-microsoft'
      ? microsoftFlagRef.current
      : stateSsoFlagRef.current,
}))

vi.mock('@/services/tracking', () => ({
  PostHogService: {
    setEmailDomainForFlags: vi.fn(),
  },
}))

vi.mock('@/auth/ssoProviders', () => ({
  googleIdpAlias: () => googleAliasRef.current,
  microsoftIdpAlias: () => microsoftAliasRef.current,
}))

// Partial mock: src/translations/index.ts (pulled in transitively by
// serviceReachabilityMonitor) needs the real initReactI18next export.
vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>()
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, options?: Record<string, unknown>) => {
        // Interpolated values are appended so tests can tell two renders of the same key apart
        // (the provider buttons all share `login.sso.provider.*`, only the brand differs).
        const value = options?.domain ?? options?.brand
        return value === undefined ? key : `${key}:${String(value)}`
      },
    }),
    Trans: ({ i18nKey }: { i18nKey: string }) => <span>{i18nKey}</span>,
  }
})

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    user: null,
    token: null,
    loading: false,
    signinWithProvider: signinWithProviderMock,
    signinWithPassword: signinWithPasswordMock,
  }),
}))

vi.mock('@/apollo/main/client', () => ({
  client: { clearStore: vi.fn().mockResolvedValue(undefined) },
}))

vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))

// Stateful mock: the real hook resolves the option after the email is typed, and the component
// only re-renders because that state changes.
vi.mock(
  '@/components/molecules/Form/AccountManagement/Login/sso/useSsoEmailDiscovery',
  async () => {
    const { useState } = await import('react')
    return {
      useSsoEmailDiscovery: () => {
        const [option, setOption] = useState<unknown>(null)
        return {
          discover: (email: string) => {
            discoverMock(email)
            setOption(discoveryStateRef.current)
          },
          resolveNow: vi.fn(),
          option,
          checking: false,
          reset: () => {
            setOption(null)
          },
        }
      },
    }
  }
)

import type { LastLoginMethod } from '@/auth/lastLoginMethod'

import { LoginForm } from './loginForm'

const PROCONNECT_OPTION = {
  idpAlias: 'proconnect',
  displayName: 'ProConnect',
  kind: 'ProConnect' as const,
  networkName: 'Bretagne Porte de Loire Communauté',
  networkSlug: 'bplc',
  networkLogoUrl: null,
}

const CUSTOM_OPTION = {
  idpAlias: 'network-bplc',
  displayName: 'Mégalis Bretagne',
  kind: 'CustomOidc' as const,
  networkName: 'BPLC',
  networkSlug: 'bplc',
  networkLogoUrl: null,
}

const emailInput = () => screen.getByLabelText('login.form.email.label')
const passwordInput = () => screen.getByLabelText('login.form.password.label')
/** Icon-only, so it can only be found by its accessible name. */
const googlePill = () => screen.getByRole('button', { name: /:Google$/ })

const renderForm = () =>
  render(
    <LoginForm lastMethod={lastMethodRef.current as LastLoginMethod | null} />
  )

beforeEach(() => {
  vi.clearAllMocks()
  stateSsoFlagRef.current = true
  microsoftFlagRef.current = false
  googleAliasRef.current = 'google'
  microsoftAliasRef.current = null
  discoveryStateRef.current = null
  lastMethodRef.current = null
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

describe('LoginCredentialsStep — default layout', () => {
  it('shows email, password, submit AND the provider list from the first paint', () => {
    renderForm()

    expect(emailInput()).toBeInTheDocument()
    expect(passwordInput()).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'login.form.button' })
    ).toBeInTheDocument()
    expect(screen.getByText('login.sso.orContinueWith')).toBeInTheDocument()
    expect(googlePill()).toBeInTheDocument()
  })

  it('names the icon-only provider buttons for assistive technology', () => {
    microsoftFlagRef.current = true
    microsoftAliasRef.current = 'microsoft'
    renderForm()

    // No visible label to fall back on: the accessible name is all a screen reader gets.
    expect(googlePill()).toHaveAccessibleName(
      'login.sso.provider.continue:Google'
    )
    expect(
      screen.getByRole('button', {
        name: 'login.sso.provider.continue:Microsoft 365',
      })
    ).toBeInTheDocument()
  })

  it('hides the Microsoft pill entirely when the flag is used as a kill-switch', () => {
    renderForm()

    expect(
      screen.queryByRole('button', { name: /Microsoft 365/ })
    ).not.toBeInTheDocument()
  })

  it('marks the Microsoft pill as unavailable while no broker alias is configured', () => {
    microsoftFlagRef.current = true
    // Nos Communs patch (15 December 2026): once one provider is wired, the "coming soon" ones
    // are no longer shown; the unavailable state is checked with no provider wired.
    googleAliasRef.current = null
    renderForm()

    const pill = screen.getByRole('button', {
      name: 'login.sso.provider.comingSoon:Microsoft 365',
    })
    // aria-disabled, not disabled: a disabled icon button is unreachable, and an unlabelled
    // unreachable icon is invisible to keyboard and screen-reader users.
    expect(pill).toHaveAttribute('aria-disabled', 'true')
    fireEvent.click(pill)
    expect(signinWithProviderMock).not.toHaveBeenCalled()
  })

  it('hides the "coming soon" pills once a provider is wired, with a note under the buttons', () => {
    microsoftFlagRef.current = true
    renderForm()

    expect(googlePill()).toBeInTheDocument()
    expect(
      screen.queryByRole('button', {
        name: 'login.sso.provider.comingSoon:Microsoft 365',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('nosCommuns.connexionExterne.note')
    ).toBeInTheDocument()
  })

  it('makes the Microsoft pill clickable once its broker alias exists', () => {
    microsoftFlagRef.current = true
    microsoftAliasRef.current = 'microsoft'
    renderForm()

    fireEvent.click(
      screen.getByRole('button', {
        name: 'login.sso.provider.continue:Microsoft 365',
      })
    )

    expect(signinWithProviderMock).toHaveBeenCalledWith(
      'microsoft',
      expect.anything()
    )
  })

  it('never advertises FranceConnect, not even as coming soon', () => {
    // Removed from the screen entirely until the integration is wired: the State SSO flag is
    // ON in this block, so this asserts the removal and not just the gate.
    microsoftFlagRef.current = true
    renderForm()

    expect(screen.queryByText('FranceConnect')).not.toBeInTheDocument()
    expect(googlePill()).toBeInTheDocument()
  })

  it('submits email + password directly, with no intermediate step', async () => {
    signinWithPasswordMock.mockResolvedValue(undefined)
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'jean@gmail.com' } })
    fireEvent.change(passwordInput(), { target: { value: 'hunter2' } })
    fireEvent.click(screen.getByRole('button', { name: 'login.form.button' }))

    await waitFor(() => {
      expect(signinWithPasswordMock).toHaveBeenCalledWith(
        'jean@gmail.com',
        'hunter2'
      )
    })
  })

  it('records the password method only after a login that succeeded', async () => {
    signinWithPasswordMock.mockResolvedValue(undefined)
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'jean@gmail.com' } })
    fireEvent.change(passwordInput(), { target: { value: 'hunter2' } })
    fireEvent.click(screen.getByRole('button', { name: 'login.form.button' }))

    await waitFor(() => {
      expect(window.localStorage.getItem('communo:login:lastMethod')).toContain(
        'password'
      )
    })
  })

  it('does not record a method when the password login failed', async () => {
    window.localStorage.removeItem('communo:login:lastMethod')
    signinWithPasswordMock.mockRejectedValue(new Error('invalid_grant'))
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'jean@gmail.com' } })
    fireEvent.change(passwordInput(), { target: { value: 'wrong' } })
    fireEvent.click(screen.getByRole('button', { name: 'login.form.button' }))

    await waitFor(() => {
      expect(signinWithPasswordMock).toHaveBeenCalled()
    })
    expect(window.localStorage.getItem('communo:login:lastMethod')).toBeNull()
  })
})

describe('LoginCredentialsStep — additive discovery', () => {
  it('adds the ProConnect button to the list while keeping the password form', async () => {
    discoveryStateRef.current = PROCONNECT_OPTION
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'marie@bplc.bzh' } })

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /ProConnect/ })
      ).toBeInTheDocument()
    })
    // Additive, not a step change: the credentials form is still fully there.
    expect(passwordInput()).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'login.form.button' })
    ).toBeInTheDocument()
    expect(googlePill()).toBeInTheDocument()
    expect(
      screen.getByText('login.sso.agentDomain.notice:@bplc.bzh')
    ).toBeInTheDocument()
  })

  it('adds a network custom connector next to the other providers', async () => {
    discoveryStateRef.current = CUSTOM_OPTION
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'user@acme.com' } })

    await waitFor(() => {
      expect(screen.getByText('Mégalis Bretagne')).toBeInTheDocument()
    })
    expect(passwordInput()).toBeInTheDocument()
  })

  it('starts the SSO redirect with the typed email as login_hint', async () => {
    discoveryStateRef.current = PROCONNECT_OPTION
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'marie@bplc.bzh' } })
    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: /ProConnect/ })
      ).toBeInTheDocument()
    })
    fireEvent.click(screen.getByRole('button', { name: /ProConnect/ }))

    expect(signinWithProviderMock).toHaveBeenCalledWith(
      'proconnect',
      expect.objectContaining({ loginHint: 'marie@bplc.bzh' })
    )
  })
})

describe('LoginCredentialsStep — last used badges', () => {
  it('marks the password button when the last successful login used a password', () => {
    lastMethodRef.current = { type: 'password' }
    renderForm()

    expect(screen.getByText('login.lastUsed')).toBeInTheDocument()
  })

  it('marks the Google pill when the last successful login went through Google', () => {
    lastMethodRef.current = { type: 'sso', idpAlias: 'google' }
    renderForm()

    // The icon-only pill wears a bare dot, so the hint has to live in its accessible name —
    // otherwise it would exist for sighted users only.
    expect(
      screen.getByRole('button', {
        name: 'login.sso.provider.continueLastUsed:Google',
      })
    ).toBeInTheDocument()
  })

  it('shows no badge on a browser that never signed in', () => {
    renderForm()

    expect(screen.queryByText('login.lastUsed')).not.toBeInTheDocument()
    expect(googlePill()).toHaveAccessibleName(
      'login.sso.provider.continue:Google'
    )
  })

  it('marks the detected provider when it was the last method used', async () => {
    lastMethodRef.current = { type: 'sso', idpAlias: 'proconnect' }
    discoveryStateRef.current = PROCONNECT_OPTION
    renderForm()

    // Invisible until the domain resolves the provider…
    expect(screen.queryByText('login.lastUsed')).not.toBeInTheDocument()

    fireEvent.change(emailInput(), { target: { value: 'marie@bplc.bzh' } })

    await waitFor(() => {
      expect(screen.getByText('login.lastUsed')).toBeInTheDocument()
    })
  })
})

describe('LoginCredentialsStep — State SSO feature flag off', () => {
  beforeEach(() => {
    stateSsoFlagRef.current = false
  })

  it('shows nothing about ProConnect for an agent domain', async () => {
    discoveryStateRef.current = PROCONNECT_OPTION
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'marie@bplc.bzh' } })

    await waitFor(() => {
      expect(discoverMock).toHaveBeenCalled()
    })
    expect(
      screen.queryByRole('button', { name: /ProConnect/ })
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/agentDomain/)).not.toBeInTheDocument()
    // The regular form is untouched.
    expect(passwordInput()).toBeInTheDocument()
  })

  it('still shows a network custom connector, which is a shipped feature', async () => {
    discoveryStateRef.current = CUSTOM_OPTION
    renderForm()

    fireEvent.change(emailInput(), { target: { value: 'user@acme.com' } })

    await waitFor(() => {
      expect(screen.getByText('Mégalis Bretagne')).toBeInTheDocument()
    })
  })
})
