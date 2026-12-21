import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

const { fromParamRef, loginFormPropsRef } = vi.hoisted(() => ({
  fromParamRef: { current: null as string | null },
  loginFormPropsRef: {
    current: null as {
      onDiscoveredOptionChange?: (option: unknown) => void
    } | null,
  },
}))

vi.mock('@/routing', () => ({
  Link: ({ to, children }: { to: string; children?: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.networkName ? `${key}:${String(options.networkName)}` : key,
  }),
}))

vi.mock('nuqs', () => ({
  useQueryState: () => [fromParamRef.current, vi.fn()],
}))

vi.mock('@/components/atoms/Meta/Meta', () => ({ Meta: () => null }))
vi.mock(
  '@/components/molecules/Form/AccountManagement/Login/loginForm',
  () => ({
    // Captures the props so a test can simulate the form reporting a discovered network.
    LoginForm: (props: {
      onDiscoveredOptionChange?: (option: unknown) => void
    }) => {
      loginFormPropsRef.current = props
      return <div>LOGIN_FORM</div>
    },
  })
)

import { act } from 'react'

import { LoginView } from '../LoginView'

beforeEach(() => {
  vi.clearAllMocks()
  fromParamRef.current = null
  loginFormPropsRef.current = null
  window.localStorage.clear()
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

describe('LoginView', () => {
  it('renders the classic login form', () => {
    render(<LoginView />)

    expect(screen.getByText('LOGIN_FORM')).toBeInTheDocument()
  })

  it('shows the neutral title on a browser that never signed in', () => {
    render(<LoginView />)

    expect(screen.getByText('login.title')).toBeInTheDocument()
    expect(screen.queryByText('login.titleReturning')).not.toBeInTheDocument()
  })

  it('greets a returning browser with the welcome-back title', () => {
    // Same signal as the "last used" badge: a recorded successful login. It survives logout on
    // purpose, so the greeting works even for a signed-out returning visitor.
    window.localStorage.setItem(
      'communo:login:lastMethod',
      JSON.stringify({ type: 'password' })
    )
    render(<LoginView />)

    expect(screen.getByText('login.titleReturning')).toBeInTheDocument()
    expect(screen.queryByText('login.title')).not.toBeInTheDocument()
  })

  it('brands itself with the network name once the form reports a discovered option', () => {
    render(<LoginView />)

    act(() => {
      loginFormPropsRef.current?.onDiscoveredOptionChange?.({
        idpAlias: 'proconnect',
        displayName: 'ProConnect',
        kind: 'ProConnect',
        networkName: 'Bretagne Porte de Loire Communauté',
        networkSlug: 'bplc',
        networkLogoUrl: 'https://cdn.example/bplc.png',
      })
    })

    expect(
      screen.getByText(
        'login.sso.dedicated.title:Bretagne Porte de Loire Communauté'
      )
    ).toBeInTheDocument()
    expect(screen.queryByText('login.title')).not.toBeInTheDocument()
  })

  it('carries ?from= into the register link so the deep link survives signup', () => {
    fromParamRef.current = '/pooling/materials/drill'
    render(<LoginView />)

    expect(
      screen.getByText('login.form.register').closest('a')
    ).toHaveAttribute('href', '/register?from=%2Fpooling%2Fmaterials%2Fdrill')
  })
})
