import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>()
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string, options?: Record<string, unknown>) =>
        key === 'communities.show.actions.askToJoin.modal.placeholder'
          ? `Hello ${(options?.community as { name: string } | undefined)?.name}`
          : key,
    }),
  }
})

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ user: { firstname: 'Alex', gender: 'male' } }),
}))

import { RequestToJoinButton } from './RequestToJoinButton'

const onRequest = vi.fn()

const renderButton = (isPending = false) =>
  render(
    <RequestToJoinButton
      circleId="/circles/42"
      circleName="Steriad Bain-de-Bretagne"
      isPending={isPending}
      isRequesting={false}
      onRequest={onRequest}
    />
  )

beforeEach(() => {
  vi.clearAllMocks()
  onRequest.mockResolvedValue(true)
  // next-themes (color mode) reads matchMedia on mount; jsdom has none.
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

describe('RequestToJoinButton', () => {
  it('asks for a message instead of firing the request straight away', async () => {
    const user = userEvent.setup()
    renderButton()

    await user.click(
      screen.getByRole('button', {
        name: 'register.wizard.profiles.member.join.cta',
      })
    )

    expect(
      await screen.findByDisplayValue('Hello Steriad Bain-de-Bretagne')
    ).toBeInTheDocument()
    // The whole point of the dialog: nothing is sent until the user confirms.
    expect(onRequest).not.toHaveBeenCalled()
  })

  it('sends the edited message with the request', async () => {
    const user = userEvent.setup()
    renderButton()

    await user.click(
      screen.getByRole('button', {
        name: 'register.wizard.profiles.member.join.cta',
      })
    )
    const textarea = await screen.findByDisplayValue(
      'Hello Steriad Bain-de-Bretagne'
    )
    await user.clear(textarea)
    await user.type(textarea, 'Coucou')
    await user.click(screen.getByRole('button', { name: /global:send/ }))

    await waitFor(() => {
      expect(onRequest).toHaveBeenCalledWith('/circles/42', 'Coucou')
    })
  })

  it('keeps the dialog open when the request failed, so the message is not lost', async () => {
    onRequest.mockResolvedValue(false)
    const user = userEvent.setup()
    renderButton()

    await user.click(
      screen.getByRole('button', {
        name: 'register.wizard.profiles.member.join.cta',
      })
    )
    await screen.findByDisplayValue('Hello Steriad Bain-de-Bretagne')
    await user.click(screen.getByRole('button', { name: /global:send/ }))

    await waitFor(() => {
      expect(onRequest).toHaveBeenCalled()
    })
    expect(
      screen.getByDisplayValue('Hello Steriad Bain-de-Bretagne')
    ).toBeInTheDocument()
  })

  it('offers nothing to click once a request is already pending', () => {
    renderButton(true)

    expect(
      screen.getByRole('button', {
        name: /register.wizard.profiles.member.join.requestedShort/,
      })
    ).toBeDisabled()
  })
})
