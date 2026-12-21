import { SEAT_FACE_CLASS } from '@/components/molecules/Map/seats/seatElement'

import { type Box as Rect, offsetBox, relativeBox } from './hoverCardGeometry'
import type { HoverTarget } from './hoverIntent'
import { PIN_NAME_CLASS, PIN_THUMB_CLASS } from './pinElements'

/**
 * The morphing of a marker of the map into its hover card (`MapHoverCard`): the boxes it
 * starts from, read off the marker, and those it grows to. Plain DOM reads, no React.
 */

/** Length of the morphing, both ways (ms); none with reduced motion. */
export const MORPH_DURATION = 260
export const BORDER = 2

/** Width of a result's card, and the photo across its top (CSS px). */
export const PIN_CARD_WIDTH = 264
export const PIN_PHOTO_HEIGHT = 132
/** Without a picture, a shorter band for the placeholder: no large empty box. */
export const PIN_PLACEHOLDER_HEIGHT = 72

/** Height of the photo band of a result's card. */
export const pinPhotoHeight = (hasPicture: boolean) =>
  hasPicture ? PIN_PHOTO_HEIGHT : PIN_PLACEHOLDER_HEIGHT
/** Room around the photo inside the card's border. */
export const PIN_PHOTO_INSET = 4
/** Width of a seat's card, and its logo at the top start. */
export const SEAT_CARD_WIDTH = 248
export const SEAT_LOGO_SIZE = 48
export const SEAT_LOGO_INSET = 12

export const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'

export type Phase = 'from' | 'open' | 'closing'

export type Shown = {
  target: HoverTarget
  /** The marker in the map region: where the card starts and folds back to. */
  from: Rect
  /** Its thumbnail (or a seat's face), inside the card's border at the start. */
  thumbFrom: Rect
  /** The short name of a pin, beside its thumbnail: it fades as the card grows. */
  face: { box: Rect; text: string } | null
}

/**
 * The marker's boxes once its own transitions are over: when the card folds, the marker is
 * often changing state (unpointed, unhovered, refolded to its thumbnail at a low zoom), and a
 * box read mid-way would leave the card short of it. Its running transitions are cut — under
 * the card, unseen — and set back at once: no value changes after, none restarts.
 */
export const measureSettled = (
  target: HoverTarget,
  region: HTMLElement
): Shown => {
  const thumbClass = target.kind === 'pin' ? PIN_THUMB_CLASS : SEAT_FACE_CLASS
  const parts = [
    target.element,
    ...Array.from(
      target.element.querySelectorAll<HTMLElement>(`.${thumbClass}`)
    ),
  ]
  const saved = parts.map((part) => part.style.transition)
  parts.forEach((part) => {
    part.style.transition = 'none'
  })
  try {
    return measure(target, region)
  } finally {
    parts.forEach((part, index) => {
      part.style.transition = saved[index]
    })
  }
}

export const measure = (target: HoverTarget, region: HTMLElement): Shown => {
  const { element } = target
  const from = relativeBox(element, region)
  const inside = (part: Element | null): Rect | null =>
    part
      ? offsetBox(
          relativeBox(part, region),
          -from.left - BORDER,
          -from.top - BORDER
        )
      : null
  const thumbClass = target.kind === 'pin' ? PIN_THUMB_CLASS : SEAT_FACE_CLASS
  const thumbFrom = inside(element.querySelector(`.${thumbClass}`)) ?? {
    left: 0,
    top: 0,
    width: from.height,
    height: from.height,
  }
  const text = element.querySelector(`.${PIN_NAME_CLASS}`)
  const textBox = inside(text)
  const face =
    textBox && textBox.width > 0
      ? { box: textBox, text: text?.textContent ?? '' }
      : null

  return { target, from, thumbFrom, face }
}

/** The picture once grown: the photo across a result's card, the logo at a seat's start. */
export const thumbTo = (
  kind: HoverTarget['kind'],
  width: number,
  hasPicture = true
): Rect =>
  kind === 'pin'
    ? {
        left: PIN_PHOTO_INSET,
        top: PIN_PHOTO_INSET,
        width: width - 2 * BORDER - 2 * PIN_PHOTO_INSET,
        height: pinPhotoHeight(hasPicture),
      }
    : {
        left: SEAT_LOGO_INSET,
        top: SEAT_LOGO_INSET,
        width: SEAT_LOGO_SIZE,
        height: SEAT_LOGO_SIZE,
      }

/** The CSS transition of `properties` along the morphing, after `delay` ms. */
export const morphTransition = (properties: string[], delay = 0) =>
  properties
    .map((property) => `${property} ${MORPH_DURATION}ms ${EASE} ${delay}ms`)
    .join(', ')

/**
 * The state of the card, as a small machine. `key` names each opening: a new one mounts a
 * fresh card on its marker, never the previous card sliding over from another marker.
 *
 * - `open`: a marker is rested on — the card sits on it (`from`), measured, about to grow;
 * - `grow`: its content laid out, the card grows to `to` (`open`);
 * - `fold`: it folds back onto the marker's box read again now (`back`), where the marker
 *   really is (`closing`); without a box (never grown, marker gone) it goes at once;
 * - `gone`: removed, the marker alone shows.
 */
export type CardState = {
  shown: Shown | null
  phase: Phase
  to: Rect | null
  key: number
}

export type CardEvent =
  | { type: 'open'; shown: Shown }
  | { type: 'grow'; to: Rect }
  | { type: 'fold'; back: Shown | null }
  | { type: 'gone' }

export const INITIAL_CARD: CardState = {
  shown: null,
  phase: 'from',
  to: null,
  key: 0,
}

export const cardReducer = (state: CardState, event: CardEvent): CardState => {
  switch (event.type) {
    case 'open':
      return { shown: event.shown, phase: 'from', to: null, key: state.key + 1 }
    case 'grow':
      return state.shown && state.phase === 'from'
        ? { ...state, phase: 'open', to: event.to }
        : state
    case 'fold':
      if (!state.shown) {
        return state
      }
      if (!event.back || state.phase === 'from') {
        return { ...state, shown: null, phase: 'from', to: null }
      }

      return { ...state, shown: event.back, phase: 'closing' }
    case 'gone':
      return state.shown
        ? { ...state, shown: null, phase: 'from', to: null }
        : state
  }
}
