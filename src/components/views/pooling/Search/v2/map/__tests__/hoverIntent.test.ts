import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { SEAT_CLASS } from '@/components/molecules/Map/seats/seatElement'

import {
  CARD_ATTRIBUTE,
  CLOSE_GRACE,
  createHoverIntent,
  type HoverIntent,
  OPEN_DELAY,
} from '../hoverIntent'
import { PIN_CLASS } from '../pinElements'

const pointer = (
  type: string,
  target: Element,
  pointerType = 'mouse'
): Event => {
  const event = new MouseEvent(type, { bubbles: type !== 'pointerleave' })
  Object.defineProperty(event, 'pointerType', { value: pointerType })
  target.dispatchEvent(event)

  return event
}

describe('createHoverIntent', () => {
  let root: HTMLElement
  let pin: HTMLButtonElement
  let other: HTMLButtonElement
  let seat: HTMLButtonElement
  let card: HTMLElement
  let intent: HoverIntent
  const onChange = vi.fn()

  const button = (className: string, slug: string | null) => {
    const element = document.createElement('button')
    element.className = className
    if (slug) {
      element.dataset.slug = slug
    }
    root.append(element)

    return element
  }

  beforeEach(() => {
    vi.useFakeTimers()
    onChange.mockReset()
    root = document.createElement('div')
    document.body.append(root)
    pin = button(PIN_CLASS, 'chair')
    other = button(PIN_CLASS, 'table')
    seat = button(SEAT_CLASS, 'repair')
    card = document.createElement('div')
    card.setAttribute(CARD_ATTRIBUTE, '')
    root.append(card)
    intent = createHoverIntent(root, onChange)
  })

  afterEach(() => {
    intent.destroy()
    root.remove()
    vi.useRealTimers()
  })

  const opened = () => onChange.mock.calls.at(-1)?.[0] ?? null

  it('opens once the pointer has rested on a pin for the delay', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY - 1)
    expect(onChange).not.toHaveBeenCalled()

    vi.advanceTimersByTime(1)
    expect(opened()).toMatchObject({
      element: pin,
      kind: 'pin',
      via: 'pointer',
    })
  })

  it('opens on the seat of a single community, not on a group of seats', () => {
    pointer('pointerover', seat)
    vi.advanceTimersByTime(OPEN_DELAY)
    expect(opened()).toMatchObject({ element: seat, kind: 'seat' })

    const group = button(SEAT_CLASS, null)
    intent.close(true)
    onChange.mockReset()
    pointer('pointerover', group)
    vi.advanceTimersByTime(OPEN_DELAY)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('does not open when the pointer passes over a pin', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY / 2)
    pointer('pointerover', root)
    vi.advanceTimersByTime(OPEN_DELAY)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('ignores a touch: the pins keep their own behaviour', () => {
    pointer('pointerover', pin, 'touch')
    vi.advanceTimersByTime(OPEN_DELAY)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('stays open while the pointer crosses to the card, folds once it leaves', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    pointer('pointerover', card)
    vi.advanceTimersByTime(CLOSE_GRACE * 2)
    expect(opened()).not.toBeNull()

    pointer('pointerover', root)
    vi.advanceTimersByTime(CLOSE_GRACE - 1)
    expect(opened()).not.toBeNull()
    vi.advanceTimersByTime(1)
    expect(opened()).toBeNull()
    expect(onChange.mock.calls.at(-1)?.[1]).toEqual({ instant: false })
  })

  it('folds when the pointer leaves the map', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    pointer('pointerleave', root)
    vi.advanceTimersByTime(CLOSE_GRACE)

    expect(opened()).toBeNull()
  })

  it('moves to another pin once the pointer rests on it', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    pointer('pointerover', other)
    vi.advanceTimersByTime(OPEN_DELAY)

    expect(opened()).toMatchObject({ element: other })
  })

  it('folds on Escape, and stays folded until another marker is pointed at', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
    })
    const behind = vi.fn()
    document.addEventListener('keydown', behind)
    document.body.dispatchEvent(escape)
    document.removeEventListener('keydown', behind)

    expect(opened()).toBeNull()
    // Escape folds the card only, not a dialog behind it.
    expect(behind).not.toHaveBeenCalled()

    onChange.mockReset()
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    expect(onChange).not.toHaveBeenCalled()

    pointer('pointerover', root)
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    expect(opened()).toMatchObject({ element: pin })
  })

  it('lets Escape through when no card is open', () => {
    const behind = vi.fn()
    document.addEventListener('keydown', behind)
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    )
    document.removeEventListener('keydown', behind)

    expect(behind).toHaveBeenCalled()
  })

  it('opens on the keyboard focus of a pin, and folds when it leaves', () => {
    vi.spyOn(pin, 'matches').mockReturnValue(true)
    pin.focus()
    vi.advanceTimersByTime(OPEN_DELAY)
    expect(opened()).toMatchObject({ element: pin, via: 'focus' })

    other.focus()
    expect(opened()).toBeNull()
  })

  it('does not open on a focus that does not show (restored after a click)', () => {
    vi.spyOn(pin, 'matches').mockReturnValue(false)
    pin.focus()
    vi.advanceTimersByTime(OPEN_DELAY)

    expect(onChange).not.toHaveBeenCalled()
  })

  it('folds at once on a press of the marker, which does what it always did', () => {
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)
    pointer('pointerdown', pin)

    expect(opened()).toBeNull()
    expect(onChange.mock.calls.at(-1)?.[1]).toEqual({ instant: true })
  })

  it('stops listening once destroyed', () => {
    intent.destroy()
    pointer('pointerover', pin)
    vi.advanceTimersByTime(OPEN_DELAY)

    expect(onChange).not.toHaveBeenCalled()
  })
})
