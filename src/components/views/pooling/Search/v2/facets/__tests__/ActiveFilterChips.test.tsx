import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { ActiveFilterChips } from '../ActiveFilterChips'
import type { ActiveFilterChip } from '../activeFilters'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.label ? `${key} ${String(options.label)}` : key,
  }),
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

const CHIPS: ActiveFilterChip[] = [
  {
    key: 'dates',
    filters: ['from', 'to'],
    label: '20 oct. → 26 oct.',
    remove: { from: null, to: null },
  },
  {
    key: 'qty',
    filters: ['qty'],
    label: '× 7',
    remove: { qty: null },
  },
]

/** The page: removing a chip drops it from the list, as the URL does. */
const Harness = ({
  onRemove,
  layout,
}: {
  onRemove: (patch: unknown) => void
  layout?: 'inline' | 'scroll'
}) => {
  const [chips, setChips] = useState(CHIPS)
  return (
    <ActiveFilterChips
      chips={chips}
      layout={layout}
      onClearAll={() => setChips([])}
      onRemove={(patch) => {
        onRemove(patch)
        setChips((current) =>
          current.filter(
            (chip) => !Object.keys(patch).includes(chip.filters[0])
          )
        )
      }}
    />
  )
}

describe('ActiveFilterChips', () => {
  it('names each chip by what it removes', () => {
    render(<Harness onRemove={vi.fn()} />)

    const group = screen.getByRole('group', {
      name: 'pooling.search.v2.chips.label',
    })
    const buttons = within(group).getAllByRole('button', {
      name: /^pooling\.search\.v2\.chips\.remove /,
    })
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'pooling.search.v2.chips.remove 20 oct. → 26 oct.',
      'pooling.search.v2.chips.remove × 7',
    ])
    // The close buttons are the targets the chips size: they have to be found by their part.
    for (const button of buttons) {
      expect(button).toHaveAttribute('data-part', 'close-trigger')
    }
  })

  it.each(['inline', 'scroll'] as const)(
    'removes a chip and moves the focus to the first remaining one (%s)',
    async (layout) => {
      const onRemove = vi.fn()
      render(<Harness onRemove={onRemove} layout={layout} />)

      await userEvent.click(
        screen.getByRole('button', {
          name: 'pooling.search.v2.chips.remove 20 oct. → 26 oct.',
        })
      )

      expect(onRemove).toHaveBeenCalledWith({ from: null, to: null })
      const remaining = screen.getByRole('button', {
        name: 'pooling.search.v2.chips.remove × 7',
      })
      await waitFor(() => expect(remaining).toHaveFocus())
    }
  )

  it('renders nothing without chips', () => {
    render(
      <ActiveFilterChips chips={[]} onRemove={vi.fn()} onClearAll={vi.fn()} />
    )

    expect(screen.queryByRole('group')).not.toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
