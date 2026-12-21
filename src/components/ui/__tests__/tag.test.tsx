import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { Tag } from '../tag'

beforeAll(() => {
  // next-themes (color mode of the app Provider) reads it; jsdom has none.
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
})

describe('Tag', () => {
  it('renders a plain tag without a close button', () => {
    render(<Tag>Chairs</Tag>)

    expect(screen.getByText('Chairs')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('offers a named close button that a parent can find by its part', async () => {
    const onClose = vi.fn()
    render(
      <Tag onClose={onClose} closeLabel="Remove the filter Chairs">
        Chairs
      </Tag>
    )

    const close = screen.getByRole('button', {
      name: 'Remove the filter Chairs',
    })
    expect(close).toHaveAttribute('type', 'button')
    expect(close).toHaveAttribute('data-part', 'close-trigger')
    expect(close.closest('[data-scope="tag"]')).toBe(close)

    await userEvent.click(close)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
