import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { PreviewDescription } from '../PreviewDescription'

vi.mock('react-i18next', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react-i18next')>()),
  useTranslation: () => ({ t: (key: string) => key }),
}))

// jsdom lays nothing out: the heights tell whether the text overflows its ten lines.
const mockHeights = (scrollHeight: number, clientHeight: number) => {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(
    scrollHeight
  )
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(
    clientHeight
  )
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('PreviewDescription', () => {
  it('shows a short description whole, without "see more"', () => {
    mockHeights(60, 60)
    render(<PreviewDescription description="Une chaise pliante." />)

    expect(screen.getByText('Une chaise pliante.')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('cuts a long one, "see more" unfolding it and "see less" folding it back', async () => {
    mockHeights(600, 200)
    render(<PreviewDescription description={'Ligne\n'.repeat(30)} />)

    const more = screen.getByRole('button', {
      name: 'pooling.search.v2.preview.description.more',
    })
    expect(more).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(more)

    const less = screen.getByRole('button', {
      name: 'pooling.search.v2.preview.description.less',
    })
    expect(less).toHaveAttribute('aria-expanded', 'true')
    await userEvent.click(less)
    expect(
      screen.getByRole('button', {
        name: 'pooling.search.v2.preview.description.more',
      })
    ).toBeInTheDocument()
  })
})
