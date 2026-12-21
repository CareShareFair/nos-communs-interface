import { act, fireEvent, render, screen } from '@testing-library/react'
import React, { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  HOLD_REPEAT_DELAY_MS,
  HOLD_REPEAT_INTERVAL_MS,
  HOLD_SPEED_UP_EVERY_MS,
  holdStepAmount,
  useHoldRepeat,
} from '@/hooks/useHoldRepeat'

const Plus = ({
  onStep,
  disabled,
}: {
  onStep: (amount: number) => boolean | void
  disabled?: boolean
}) => {
  const hold = useHoldRepeat({ onStep, disabled })
  return (
    <button type="button" {...hold}>
      +
    </button>
  )
}

/** A counter clamped to `max`, the way the steppers use the hook. */
const Counter = ({ max }: { max: number }) => {
  const [value, setValue] = useState(0)
  const onStep = vi.fn((amount: number) => {
    const next = Math.min(max, value + amount)
    setValue(next)
    return next < max
  })
  return (
    <>
      <Plus onStep={onStep} disabled={value >= max} />
      <output data-testid="value">{value}</output>
    </>
  )
}

const button = () => screen.getByRole('button')
/** Tick by tick, each in its own act: the step reads the rendered value. */
const advance = (ms: number) => {
  for (let left = ms; left > 0; left -= HOLD_REPEAT_INTERVAL_MS) {
    const chunk = Math.min(left, HOLD_REPEAT_INTERVAL_MS)
    act(() => {
      vi.advanceTimersByTime(chunk)
    })
  }
}

/** jsdom has no PointerEvent: a MouseEvent carries the button. */
const pointerDown = (el: HTMLElement, mouseButton = 0) =>
  fireEvent(
    el,
    new MouseEvent('pointerdown', { bubbles: true, button: mouseButton })
  )

describe('useHoldRepeat', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('steps once right away, then repeats after the delay', () => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    pointerDown(button())
    expect(onStep).toHaveBeenCalledTimes(1)
    expect(onStep).toHaveBeenLastCalledWith(1)

    advance(HOLD_REPEAT_DELAY_MS - 1)
    expect(onStep).toHaveBeenCalledTimes(1)
    advance(1)
    expect(onStep).toHaveBeenCalledTimes(2)
    advance(HOLD_REPEAT_INTERVAL_MS * 10)
    expect(onStep).toHaveBeenCalledTimes(12)
    expect(onStep.mock.calls.every(([amount]) => amount === 1)).toBe(true)
  })

  it('doubles the step after 5 s, and again after 10 s', () => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    pointerDown(button())
    advance(HOLD_SPEED_UP_EVERY_MS - HOLD_REPEAT_INTERVAL_MS)
    expect(onStep).toHaveBeenLastCalledWith(1)
    advance(HOLD_REPEAT_INTERVAL_MS)
    expect(onStep).toHaveBeenLastCalledWith(2)
    advance(HOLD_SPEED_UP_EVERY_MS - HOLD_REPEAT_INTERVAL_MS)
    expect(onStep).toHaveBeenLastCalledWith(2)
    advance(HOLD_REPEAT_INTERVAL_MS)
    expect(onStep).toHaveBeenLastCalledWith(4)
    advance(HOLD_SPEED_UP_EVERY_MS)
    expect(onStep).toHaveBeenLastCalledWith(8)
  })

  it('keeps the tick rate while the step grows', () => {
    expect(
      [0, 4999, 5000, 9999, 10000, 15000, 20000].map(holdStepAmount)
    ).toEqual([1, 1, 2, 2, 4, 8, 16])
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    pointerDown(button())
    advance(HOLD_SPEED_UP_EVERY_MS * 2)
    const before = onStep.mock.calls.length
    advance(1000)
    expect(onStep.mock.calls.length - before).toBe(
      1000 / HOLD_REPEAT_INTERVAL_MS
    )
  })

  it.each([
    ['pointer up', (el: HTMLElement) => fireEvent.pointerUp(el)],
    ['pointer leave', (el: HTMLElement) => fireEvent.pointerLeave(el)],
    ['pointer cancel', (el: HTMLElement) => fireEvent.pointerCancel(el)],
    ['blur', (el: HTMLElement) => fireEvent.blur(el)],
  ])('stops on %s', (_, end) => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    pointerDown(button())
    advance(HOLD_REPEAT_DELAY_MS + HOLD_REPEAT_INTERVAL_MS)
    expect(onStep).toHaveBeenCalledTimes(3)
    end(button())
    advance(HOLD_SPEED_UP_EVERY_MS)
    expect(onStep).toHaveBeenCalledTimes(3)
  })

  it('stops on unmount', () => {
    const onStep = vi.fn()
    const { unmount } = render(<Plus onStep={onStep} />)

    pointerDown(button())
    unmount()
    advance(HOLD_SPEED_UP_EVERY_MS)
    expect(onStep).toHaveBeenCalledTimes(1)
  })

  it('stops at the max, the last step clamped to it', () => {
    render(<Counter max={57} />)

    pointerDown(button())
    // 1 + 46 steps of 1 = 47 at 4.9 s, then 2 by 2 from 5 s: 57 at 5.4 s.
    advance(HOLD_SPEED_UP_EVERY_MS + 4 * HOLD_REPEAT_INTERVAL_MS)
    expect(screen.getByTestId('value')).toHaveTextContent('57')
    advance(HOLD_SPEED_UP_EVERY_MS * 3)
    expect(screen.getByTestId('value')).toHaveTextContent('57')
  })

  it('clamps a doubled step that would go past the max', () => {
    render(<Counter max={52} />)

    pointerDown(button())
    advance(HOLD_SPEED_UP_EVERY_MS + 2 * HOLD_REPEAT_INTERVAL_MS)
    // 47 at 4.9 s, 49, 51, then 53 clamped to 52.
    expect(screen.getByTestId('value')).toHaveTextContent('52')
  })

  it('does nothing when disabled', () => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} disabled />)

    pointerDown(button())
    fireEvent.click(button())
    advance(HOLD_SPEED_UP_EVERY_MS)
    expect(onStep).not.toHaveBeenCalled()
  })

  it('ignores the other mouse buttons', () => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    pointerDown(button(), 2)
    expect(onStep).not.toHaveBeenCalled()
  })

  it('holds with Enter or Space, ignoring the key auto-repeat', () => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    fireEvent.keyDown(button(), { key: ' ' })
    expect(onStep).toHaveBeenCalledTimes(1)
    advance(HOLD_REPEAT_DELAY_MS)
    fireEvent.keyDown(button(), { key: ' ', repeat: true })
    expect(onStep).toHaveBeenCalledTimes(2)
    fireEvent.keyUp(button(), { key: ' ' })
    // The click that follows the key up is the same press.
    fireEvent.click(button())
    advance(HOLD_SPEED_UP_EVERY_MS)
    expect(onStep).toHaveBeenCalledTimes(2)
  })

  it('counts the click ending a press once, and a lone click as one step', () => {
    const onStep = vi.fn()
    render(<Plus onStep={onStep} />)

    pointerDown(button())
    fireEvent.pointerUp(button())
    fireEvent.click(button())
    expect(onStep).toHaveBeenCalledTimes(1)

    advance(1)
    // A screen reader's virtual click: no pointer nor key press.
    fireEvent.click(button())
    expect(onStep).toHaveBeenCalledTimes(2)
    expect(onStep).toHaveBeenLastCalledWith(1)
  })
})
