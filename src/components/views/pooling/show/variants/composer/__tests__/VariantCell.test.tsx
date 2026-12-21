import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key} ${JSON.stringify(options)}` : key,
  }),
}))

import {
  HOLD_REPEAT_DELAY_MS,
  HOLD_REPEAT_INTERVAL_MS,
  HOLD_SPEED_UP_EVERY_MS,
} from '@/hooks/useHoldRepeat'

import type { VariantCombinationAvailability } from '../../materialVariantsUtils'
import { VariantCell } from '../VariantCell'

const combo = (
  stock: number,
  available: number | null = null
): VariantCombinationAvailability => ({
  key: 'm|red',
  valueIds: ['red', 'm'],
  labels: ['Rouge', 'M'],
  stock,
  available,
})

/** Holds the quantity and the active cell the way the grid does. */
const Harness = ({
  cell,
  initialQuantity = 0,
  initiallyActive = false,
  hasDates = true,
  loading = false,
}: {
  cell?: VariantCombinationAvailability
  initialQuantity?: number
  initiallyActive?: boolean
  hasDates?: boolean
  loading?: boolean
}) => {
  const [quantity, setQuantity] = useState(initialQuantity)
  const [active, setActive] = useState(initiallyActive)
  return (
    <ChakraProvider value={defaultSystem}>
      <VariantCell
        combo={cell}
        label="Rouge · M"
        quantity={quantity}
        active={active}
        hasDates={hasDates}
        loading={loading}
        onActivate={() => setActive(true)}
        onQuantityChange={setQuantity}
      />
      <output data-testid="qty">{quantity}</output>
    </ChakraProvider>
  )
}

const field = () =>
  screen.getByRole('spinbutton', { name: /pooling\.show\.variants\.cellLabel/ })
const qty = () => screen.getByTestId('qty')

describe('VariantCell', () => {
  it('leaves a combination that does not exist blank, with nothing to focus', () => {
    render(<Harness />)

    expect(screen.queryByRole('spinbutton')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
    // Screen-reader text only: no visible label, no dashed border.
    const hidden = screen.getByText(/pooling\.show\.variants\.cellMissing/)
    expect(hidden).toHaveTextContent(
      'Rouge · M, pooling.show.variants.cellMissing'
    )
    expect(hidden.tagName).toBe('SPAN')
    expect(hidden.closest('[data-state="missing"]')).not.toBeNull()
    expect(
      getComputedStyle(hidden.closest('[data-state="missing"]')!).borderStyle
    ).not.toBe('dashed')
  })

  it('tells a sold-out combination and ignores clicks', async () => {
    render(<Harness cell={combo(4, 0)} />)

    const text = screen.getByText('pooling.show.variants.cellSoldOut')
    expect(screen.queryByRole('spinbutton')).toBeNull()
    await userEvent.click(text)
    expect(qty()).toHaveTextContent('0')
  })

  it('shows an empty cell with its free units', () => {
    render(<Harness cell={combo(4, 2)} />)

    expect(field()).toHaveValue('0')
    expect(field()).toHaveAttribute('inputmode', 'numeric')
    expect(field()).toHaveAttribute('aria-valuemax', '2')
    expect(
      screen.getByText('pooling.show.variants.cellAvailable {"cap":2}')
    ).toBeVisible()
    expect(field()).toHaveAttribute(
      'aria-label',
      'pooling.show.variants.cellLabel {"label":"Rouge · M","qty":0,"cap":2}'
    )
  })

  it('shows a + instead of the 0 on an empty cell, with a pointer', () => {
    render(<Harness cell={combo(4, 2)} />)

    expect(screen.getByTestId('variant-cell-plus')).toBeInTheDocument()
    expect(field()).toHaveStyle({ cursor: 'pointer', opacity: '0' })
  })

  it('shows the quantity again once the cell is picked or active', async () => {
    render(<Harness cell={combo(4, 2)} />)

    await userEvent.click(field())

    expect(screen.queryByTestId('variant-cell-plus')).toBeNull()
    expect(field()).toHaveStyle({ cursor: 'text', opacity: '1' })
  })

  it('shows no + when nothing more can be added', () => {
    render(<Harness cell={combo(4, 2)} loading />)

    expect(screen.queryByTestId('variant-cell-plus')).toBeNull()
  })

  it('picks one unit on the first click and shows the steppers', async () => {
    render(<Harness cell={combo(4, 2)} />)
    expect(
      screen.queryByRole('button', {
        name: /pooling\.show\.variants\.increment/,
      })
    ).toBeNull()

    await userEvent.click(field())

    expect(qty()).toHaveTextContent('1')
    expect(field()).toHaveValue('1')
    expect(field()).toHaveFocus()
    expect(
      screen.getByRole('button', { name: /pooling\.show\.variants\.increment/ })
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: /pooling\.show\.variants\.decrement/ })
    ).toBeVisible()
  })

  it('takes the focus with Tab without picking anything', async () => {
    render(<Harness cell={combo(4, 2)} />)

    await userEvent.tab()

    expect(field()).toHaveFocus()
    expect(qty()).toHaveTextContent('0')
    // Active: the steppers are shown.
    expect(
      screen.getByRole('button', { name: /pooling\.show\.variants\.increment/ })
    ).toBeVisible()
  })

  it('replaces the quantity with the typed one, up to the free units', async () => {
    render(<Harness cell={combo(40, 30)} initialQuantity={4} />)

    await userEvent.tab()
    await userEvent.keyboard('12')
    expect(qty()).toHaveTextContent('12')
    expect(field()).toHaveValue('12')

    await userEvent.tripleClick(field())
    await userEvent.keyboard('99')
    expect(qty()).toHaveTextContent('30')
    expect(field()).toHaveValue('30')

    // One more digit at the cap: still the cap.
    await userEvent.keyboard('5')
    expect(field()).toHaveValue('30')
  })

  it('ignores anything but digits', async () => {
    render(<Harness cell={combo(40, 30)} initialQuantity={4} />)

    await userEvent.tab()
    await userEvent.keyboard('a1,b')
    expect(qty()).toHaveTextContent('1')
    expect(field()).toHaveValue('1')
  })

  it('stays empty while typing and commits 0 on blur', async () => {
    render(<Harness cell={combo(4, 3)} initialQuantity={2} />)

    await userEvent.tab()
    await userEvent.keyboard('{Backspace}')
    expect(field()).toHaveValue('')
    expect(qty()).toHaveTextContent('2')

    await userEvent.tab()
    expect(field()).toHaveValue('0')
    expect(qty()).toHaveTextContent('0')
  })

  it('commits an empty field as 0 on Enter', async () => {
    render(<Harness cell={combo(4, 3)} initialQuantity={2} />)

    await userEvent.tab()
    await userEvent.keyboard('{Backspace}{Enter}')
    expect(field()).toHaveValue('0')
    expect(qty()).toHaveTextContent('0')
    expect(field()).toHaveFocus()
  })

  it('disables + at the cap without losing focus', async () => {
    render(<Harness cell={combo(4, 2)} initialQuantity={1} initiallyActive />)
    const plus = screen.getByRole('button', {
      name: /pooling\.show\.variants\.increment/,
    })

    await userEvent.click(plus)
    expect(qty()).toHaveTextContent('2')
    expect(plus).toHaveAttribute('aria-disabled', 'true')

    await userEvent.click(plus)
    expect(qty()).toHaveTextContent('2')
    expect(plus).toHaveFocus()
  })

  it('adds nothing while new figures load', async () => {
    render(<Harness cell={combo(4, 2)} loading />)

    await userEvent.click(field())
    expect(qty()).toHaveTextContent('0')
    await userEvent.keyboard('{ArrowUp}')
    expect(qty()).toHaveTextContent('0')
    await userEvent.keyboard('2')
    expect(qty()).toHaveTextContent('0')
    expect(
      screen.getByRole('button', { name: /pooling\.show\.variants\.increment/ })
    ).toHaveAttribute('aria-disabled', 'true')
  })

  it('steps with the arrow keys within the free units', async () => {
    render(<Harness cell={combo(4, 3)} initialQuantity={1} initiallyActive />)
    field().focus()

    await userEvent.keyboard('{ArrowUp}{ArrowUp}')
    expect(qty()).toHaveTextContent('3')
    await userEvent.keyboard('{ArrowUp}')
    expect(qty()).toHaveTextContent('3')
    await userEvent.keyboard('{ArrowDown}')
    expect(qty()).toHaveTextContent('2')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')
    expect(qty()).toHaveTextContent('0')
    expect(field()).toHaveValue('0')
  })

  it('speeds up while + is held, up to the free units', () => {
    vi.useFakeTimers()
    try {
      render(<Harness cell={combo(80, 60)} initiallyActive />)
      const plus = screen.getByRole('button', {
        name: /pooling\.show\.variants\.increment/,
      })
      const tick = (ms: number) => {
        for (let left = ms; left > 0; left -= HOLD_REPEAT_INTERVAL_MS) {
          act(() => {
            vi.advanceTimersByTime(HOLD_REPEAT_INTERVAL_MS)
          })
        }
      }

      // jsdom has no PointerEvent: a MouseEvent carries the button.
      fireEvent(plus, new MouseEvent('pointerdown', { bubbles: true }))
      expect(qty()).toHaveTextContent('1')
      tick(HOLD_REPEAT_DELAY_MS + 4 * HOLD_REPEAT_INTERVAL_MS)
      expect(qty()).toHaveTextContent('6')
      // From 5 s, 2 by 2: 47 at 4.9 s, 49, 51…, 59, then 60 (the cap).
      tick(HOLD_SPEED_UP_EVERY_MS)
      expect(qty()).toHaveTextContent('60')
      expect(plus).toHaveAttribute('aria-disabled', 'true')
      fireEvent.pointerUp(plus)
      tick(HOLD_SPEED_UP_EVERY_MS)
      expect(qty()).toHaveTextContent('60')
    } finally {
      vi.useRealTimers()
    }
  })

  it('marks a request above the free units', () => {
    render(<Harness cell={combo(4, 1)} initialQuantity={3} />)

    expect(field().parentElement).toHaveAttribute('data-state', 'over')
  })
})
