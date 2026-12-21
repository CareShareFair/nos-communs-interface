import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import { BlockedStatusActionButton } from '../BlockedStatusActionButton'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { context?: string }) =>
      opts?.context ? `${key}_${opts.context}` : key,
  }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
  // jsdom has no ResizeObserver; the tooltip's positioning needs one.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
})

describe('BlockedStatusActionButton', () => {
  it('is a focusable, aria-disabled button described by the reason', async () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())
    render(
      <form onSubmit={onSubmit}>
        <BlockedStatusActionButton action="confirm" reason="Conflit Rouge" />
      </form>
    )
    const button = screen.getByRole('button', {
      name: 'pooling.booking.action_confirm',
    })

    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).not.toBeDisabled()
    expect(button).toHaveAccessibleDescription('Conflit Rouge')

    await userEvent.tab()
    expect(button).toHaveFocus()
    await userEvent.click(button)
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
