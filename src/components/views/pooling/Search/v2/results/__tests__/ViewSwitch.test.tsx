import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { ViewSwitch } from '../ViewSwitch'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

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

describe('ViewSwitch', () => {
  it.each(['bar', 'compact'] as const)(
    'offers the grid and the map as toggle buttons (%s)',
    async (layout) => {
      const onChange = vi.fn()
      render(<ViewSwitch value="grid" onChange={onChange} layout={layout} />)

      const group = screen.getByRole('group', {
        name: 'pooling.search.v2.view.label',
      })
      const buttons = within(group).getAllByRole('button')
      expect(buttons.map((button) => button.textContent)).toEqual([
        'pooling.search.v2.view.grid',
        'pooling.search.v2.view.map',
      ])
      expect(buttons[0]).toHaveAttribute('aria-pressed', 'true')
      expect(buttons[1]).toHaveAttribute('aria-pressed', 'false')

      await userEvent.click(buttons[1])
      expect(onChange).toHaveBeenCalledWith('map')
    }
  )

  it('does nothing on the view already shown', async () => {
    const onChange = vi.fn()
    render(<ViewSwitch value="map" onChange={onChange} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.search.v2.view.map' })
    )
    expect(onChange).not.toHaveBeenCalled()
  })
})
