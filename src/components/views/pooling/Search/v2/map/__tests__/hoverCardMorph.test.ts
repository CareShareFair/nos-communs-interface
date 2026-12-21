import { describe, expect, it } from 'vitest'

import {
  cardReducer,
  type CardState,
  INITIAL_CARD,
  measureSettled,
  PIN_PHOTO_HEIGHT,
  PIN_PLACEHOLDER_HEIGHT,
  SEAT_LOGO_SIZE,
  type Shown,
  thumbTo,
} from '../hoverCardMorph'
import type { HoverTarget } from '../hoverIntent'
import { PIN_CLASS, PIN_THUMB_CLASS } from '../pinElements'

describe('thumbTo', () => {
  it('grows the thumbnail of a pin into the photo across the card', () => {
    expect(thumbTo('pin', 264)).toEqual({
      left: 4,
      top: 4,
      width: 252,
      height: PIN_PHOTO_HEIGHT,
    })
  })

  it('keeps a shorter band for a result without a picture', () => {
    expect(thumbTo('pin', 264, false).height).toBe(PIN_PLACEHOLDER_HEIGHT)
  })

  it('grows the face of a seat into its logo, still round', () => {
    const logo = thumbTo('seat', 248)

    expect(logo.width).toBe(SEAT_LOGO_SIZE)
    expect(logo.height).toBe(SEAT_LOGO_SIZE)
  })
})

const shownOn = (slug: string, left: number, width = 150): Shown => {
  const element = document.createElement('button')
  element.dataset.slug = slug

  return {
    target: { element, kind: 'pin', via: 'pointer' },
    from: { left, top: 300, width, height: 52 },
    thumbFrom: { left: 3, top: 3, width: 42, height: 42 },
    face: null,
  }
}
const grownTo = { left: 100, top: 100, width: 264, height: 300 }

describe('cardReducer', () => {
  const opened = (shown: Shown): CardState =>
    cardReducer(cardReducer(INITIAL_CARD, { type: 'open', shown }), {
      type: 'grow',
      to: grownTo,
    })

  it('grows a card opened on a marker', () => {
    const a = shownOn('a', 380)
    const state = opened(a)

    expect(state).toMatchObject({ shown: a, phase: 'open', to: grownTo })
  })

  it('folds back onto the box of the marker read as the folding starts', () => {
    const a = shownOn('a', 380)
    // Unpointed meanwhile: the pin is now a round thumbnail, elsewhere.
    const back = { ...shownOn('a', 400, 42), target: a.target }
    const state = cardReducer(opened(a), { type: 'fold', back })

    expect(state.phase).toBe('closing')
    expect(state.shown?.from).toEqual(back.from)
    expect(state.shown?.target).toBe(a.target)
  })

  it('goes at once when the marker cannot be read back, or never grew', () => {
    const a = shownOn('a', 380)

    expect(
      cardReducer(opened(a), { type: 'fold', back: null }).shown
    ).toBeNull()
    const unGrown = cardReducer(INITIAL_CARD, { type: 'open', shown: a })
    expect(cardReducer(unGrown, { type: 'fold', back: a }).shown).toBeNull()
  })

  it('opens another marker afresh from that marker, even while folding', () => {
    const a = shownOn('a', 380)
    const b = shownOn('b', 40)
    const folding = cardReducer(opened(a), { type: 'fold', back: a })
    const next = cardReducer(folding, { type: 'open', shown: b })

    expect(next).toMatchObject({ shown: b, phase: 'from', to: null })
    // A new card, not the folding one sliding over.
    expect(next.key).not.toBe(folding.key)
  })

  it('removes the card once folded, and ignores a late growth', () => {
    const a = shownOn('a', 380)
    const folding = cardReducer(opened(a), { type: 'fold', back: a })

    expect(cardReducer(folding, { type: 'grow', to: grownTo })).toBe(folding)
    expect(cardReducer(folding, { type: 'gone' }).shown).toBeNull()
  })
})

describe('measureSettled', () => {
  it('reads the marker past its transitions, and gives them back', () => {
    const region = document.createElement('div')
    const pin = document.createElement('button')
    pin.className = PIN_CLASS
    pin.style.transition = 'padding 1s'
    const thumb = document.createElement('span')
    thumb.className = PIN_THUMB_CLASS
    pin.append(thumb)
    region.append(pin)
    const seen: string[] = []
    pin.getBoundingClientRect = () => {
      seen.push(pin.style.transition)

      return new DOMRect(10, 20, 42, 42)
    }
    const target: HoverTarget = { element: pin, kind: 'pin', via: 'pointer' }

    expect(measureSettled(target, region).from).toEqual({
      left: 10,
      top: 20,
      width: 42,
      height: 42,
    })
    expect(seen[0]).toBe('none')
    expect(pin.style.transition).toBe('padding 1s')
    expect(thumb.style.transition).toBe('')
  })
})
