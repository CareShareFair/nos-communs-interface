import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { RESULTS_COLUMN_ID } from '../layoutIds'
import { MobileMapSheet } from '../MobileMapSheet'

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

describe('MobileMapSheet', () => {
  it('unfolds and folds from its handle, named by the count', async () => {
    render(
      <MobileMapSheet countLabel="5 résultats">
        <button type="button">Barnum</button>
      </MobileMapSheet>
    )

    const handle = screen.getByRole('button', { name: '5 résultats' })
    expect(handle).toHaveAttribute('aria-expanded', 'false')
    const panel = document.getElementById(
      handle.getAttribute('aria-controls') ?? ''
    )
    expect(panel).toContainElement(
      screen.getByRole('button', { name: 'Barnum' })
    )

    await userEvent.click(handle)
    expect(handle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('search-map-sheet')).toHaveAttribute(
      'data-expanded',
      'true'
    )

    await userEvent.click(handle)
    expect(handle).toHaveAttribute('aria-expanded', 'false')
  })

  it('scrolls as the results column, which a page change brings back to the top', () => {
    render(
      <MobileMapSheet countLabel="5 résultats">
        <button type="button">Barnum</button>
      </MobileMapSheet>
    )

    const panel = document.getElementById(RESULTS_COLUMN_ID)
    expect(panel).toContainElement(
      screen.getByRole('button', { name: 'Barnum' })
    )
    expect(screen.getByRole('button', { name: '5 résultats' })).toHaveAttribute(
      'aria-controls',
      RESULTS_COLUMN_ID
    )
  })

  it('keeps the rows reachable with the keyboard while folded', async () => {
    render(
      <MobileMapSheet countLabel="2 résultats">
        <button type="button">Barnum</button>
      </MobileMapSheet>
    )

    await userEvent.tab()
    expect(screen.getByRole('button', { name: '2 résultats' })).toHaveFocus()
    await userEvent.tab()
    expect(screen.getByRole('button', { name: 'Barnum' })).toHaveFocus()
  })
})
