import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

const mockAcceptTerms = vi.fn()
const mockRefreshSession = vi.fn()
const mockSignout = vi.fn()

vi.mock('@apollo/client/react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@apollo/client/react')>()
  return {
    ...actual,
    useMutation: () => [mockAcceptTerms, { loading: false }],
  }
})

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    user: { id: '/users/jane-doe' },
    refreshSession: mockRefreshSession,
    signout: mockSignout,
  }),
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
  Trans: ({ i18nKey }: { i18nKey: string }) => <>{i18nKey}</>,
}))

// Imported after the mocks so they take effect.

import { TermsAcceptanceDialog } from '../TermsAcceptanceDialog'

const submitButton = () =>
  screen.getByRole('button', { name: 'terms.gate.submit' })

// The Chakra provider reads the colour scheme, which jsdom does not implement.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }),
})

// jsdom has no PointerEvent, which user-event builds when focus moves inside the dialog.
if (typeof window.PointerEvent === 'undefined') {
  Object.defineProperty(window, 'PointerEvent', {
    writable: true,
    value: MouseEvent,
  })
}

describe('TermsAcceptanceDialog', () => {
  beforeEach(() => {
    mockAcceptTerms.mockReset()
    mockRefreshSession.mockReset()
    mockSignout.mockReset()
  })

  it('cannot be submitted before the box is ticked', async () => {
    const user = userEvent.setup()
    render(<TermsAcceptanceDialog />)

    expect(submitButton()).toBeDisabled()

    await user.click(screen.getByRole('checkbox'))

    expect(submitButton()).toBeEnabled()
  })

  it('offers no way to close it other than accepting or signing out', async () => {
    const user = userEvent.setup()
    render(<TermsAcceptanceDialog />)

    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'terms.gate.logout',
      'terms.gate.submit',
    ])
  })

  it('records the acceptance for the signed-in user, then re-reads the session', async () => {
    const user = userEvent.setup()
    mockAcceptTerms.mockImplementation(({ onCompleted }) =>
      onCompleted({
        updateUser: {
          user: { id: '/users/jane-doe', termsAcceptanceRequired: false },
        },
      })
    )
    render(<TermsAcceptanceDialog />)

    await user.click(screen.getByRole('checkbox'))
    await user.click(submitButton())

    expect(mockAcceptTerms).toHaveBeenCalledWith(
      expect.objectContaining({
        variables: { input: { id: '/users/jane-doe', acceptTerms: true } },
      })
    )
    await waitFor(() => expect(mockRefreshSession).toHaveBeenCalledTimes(1))
  })

  it('does not let the user through when the API did not record the acceptance', async () => {
    const user = userEvent.setup()
    mockAcceptTerms.mockImplementation(({ onCompleted }) =>
      onCompleted({
        updateUser: {
          user: { id: '/users/jane-doe', termsAcceptanceRequired: true },
        },
      })
    )
    render(<TermsAcceptanceDialog />)

    await user.click(screen.getByRole('checkbox'))
    await user.click(submitButton())

    expect(mockAcceptTerms).toHaveBeenCalledTimes(1)
    expect(mockRefreshSession).not.toHaveBeenCalled()
  })

  it('lets the user sign out instead', async () => {
    const user = userEvent.setup()
    render(<TermsAcceptanceDialog />)

    await user.click(screen.getByRole('button', { name: 'terms.gate.logout' }))

    expect(mockSignout).toHaveBeenCalledTimes(1)
  })
})
