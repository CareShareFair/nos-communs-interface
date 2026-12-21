import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React, { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import {
  HOLD_REPEAT_DELAY_MS,
  HOLD_REPEAT_INTERVAL_MS,
} from '@/hooks/useHoldRepeat'

import { StepperInput } from '../stepper-input'

/** Controlled the way the call sites do it. */
const Harness = ({
  initial = 1,
  max = 30,
}: {
  initial?: number
  max?: number
}) => {
  const [value, setValue] = useState(initial)
  return (
    <ChakraProvider value={defaultSystem}>
      <StepperInput
        min={0}
        max={max}
        value={String(value)}
        onValueChange={(details) =>
          setValue(
            Number.isNaN(details.valueAsNumber) ? 0 : details.valueAsNumber
          )
        }
        inputProps={{ 'aria-label': 'Quantity' }}
      />
      <output data-testid="value">{value}</output>
    </ChakraProvider>
  )
}

describe('StepperInput', () => {
  it('turns a typed value over the max into the max right away', async () => {
    render(<Harness />)
    const input = screen.getByRole('spinbutton', { name: 'Quantity' })

    await userEvent.tripleClick(input)
    await userEvent.keyboard('99')
    // The clamp lands with the number input machine's next update.
    await waitFor(() => {
      expect(screen.getByTestId('value')).toHaveTextContent('30')
      expect(input).toHaveValue('30')
    })

    // Already at the max: one more digit does not stick either.
    await userEvent.keyboard('7')
    await waitFor(() => {
      expect(screen.getByTestId('value')).toHaveTextContent('30')
      expect(input).toHaveValue('30')
    })
  })

  it('lets a value within the range through', async () => {
    render(<Harness />)
    const input = screen.getByRole('spinbutton', { name: 'Quantity' })

    await userEvent.tripleClick(input)
    await userEvent.keyboard('12')
    expect(screen.getByTestId('value')).toHaveTextContent('12')
  })

  it('repeats while a trigger is held, without a second spin, up to the max', async () => {
    vi.useFakeTimers()
    try {
      render(<Harness initial={1} max={12} />)
      const plus = screen.getByRole('button', {
        name: 'form.stepper.increment',
      })
      // Zag applies the values asynchronously: each tick is flushed.
      const tick = async (ms: number) => {
        for (let left = ms; left > 0; left -= HOLD_REPEAT_INTERVAL_MS) {
          await act(async () => {
            vi.advanceTimersByTime(HOLD_REPEAT_INTERVAL_MS)
          })
        }
      }
      // jsdom has no PointerEvent: a MouseEvent carries the button.
      const press = () =>
        act(async () => {
          fireEvent(plus, new MouseEvent('pointerdown', { bubbles: true }))
        })

      await press()
      expect(screen.getByTestId('value')).toHaveTextContent('2')
      await tick(HOLD_REPEAT_DELAY_MS)
      expect(screen.getByTestId('value')).toHaveTextContent('3')
      await tick(4 * HOLD_REPEAT_INTERVAL_MS)
      expect(screen.getByTestId('value')).toHaveTextContent('7')
      fireEvent.pointerUp(plus)
      fireEvent.click(plus)
      await tick(1000)
      expect(screen.getByTestId('value')).toHaveTextContent('7')

      await press()
      await tick(2000)
      expect(screen.getByTestId('value')).toHaveTextContent('12')
      expect(plus).toHaveAttribute('aria-disabled', 'true')
    } finally {
      vi.useRealTimers()
    }
  })

  it('takes a click again once a hold has stopped at the bound', async () => {
    vi.useFakeTimers()
    try {
      render(<Harness initial={10} max={12} />)
      const plus = screen.getByRole('button', {
        name: 'form.stepper.increment',
      })
      const minus = screen.getByRole('button', {
        name: 'form.stepper.decrement',
      })
      const flush = (ms = HOLD_REPEAT_INTERVAL_MS) =>
        act(async () => {
          vi.advanceTimersByTime(ms)
        })

      await act(async () => {
        fireEvent(plus, new MouseEvent('pointerdown', { bubbles: true }))
      })
      await flush(HOLD_REPEAT_DELAY_MS + 2 * HOLD_REPEAT_INTERVAL_MS)
      expect(screen.getByTestId('value')).toHaveTextContent('12')
      // Still gets its release (not natively disabled), and the click of
      // that release is no extra step.
      expect(plus).not.toBeDisabled()
      fireEvent.pointerUp(plus)
      await act(async () => {
        fireEvent.click(plus)
      })
      await flush()
      expect(screen.getByTestId('value')).toHaveTextContent('12')

      // A click without a press (a screen reader's) steps each way.
      await act(async () => {
        fireEvent.click(minus)
      })
      await flush()
      expect(screen.getByTestId('value')).toHaveTextContent('11')
      await act(async () => {
        fireEvent.click(plus)
      })
      await flush()
      expect(screen.getByTestId('value')).toHaveTextContent('12')
    } finally {
      vi.useRealTimers()
    }
  })

  it('points both triggers at the field', () => {
    render(<Harness />)
    const input = screen.getByRole('spinbutton', { name: 'Quantity' })
    expect(input.id).not.toBe('')
    for (const name of ['form.stepper.increment', 'form.stepper.decrement']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute(
        'aria-controls',
        input.id
      )
    }
  })

  it('steps down with the − trigger', async () => {
    render(<Harness initial={3} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'form.stepper.decrement' })
    )
    expect(screen.getByTestId('value')).toHaveTextContent('2')
  })
})
