import {
  keepButtonRole,
  stopMapGestures,
} from '@/components/molecules/Map/markerButtons'

import type { ResultPinProperties } from './hitsToGeoJson'
import { PIN_DENSITY_ATTRIBUTE } from './pinDensity'

/**
 * DOM of the map markers of the results. The engine positions plain elements, so these are built
 * by hand; their look is in `pinStyles.ts` (theme tokens, so the brand colour of a white-label
 * network and the dark mode apply), keyed by these class names. The seats of my communities
 * are in `molecules/Map/seats`, the popup of a group in `molecules/Map/mapPopup.ts`.
 */

export const PIN_CLASS = 'search-map-pin'
/**
 * A pin folded to its thumbnail: zoomed out (`pinDensity.ts`, on the engine's container) and
 * neither hovered, focused, selected, pointed at nor peeked at by a touch. The stylesheet
 * hides its text; a tap on one peeks before opening (`pinElement`).
 */
export const FOLDED_PIN_SELECTOR = `[data-${PIN_DENSITY_ATTRIBUTE}=compact] .${PIN_CLASS}:not(:hover):not(:focus):not([data-selected=true]):not([data-pointed=true]):not([data-peeked=true])`
export const PIN_THUMB_CLASS = 'search-map-pin-thumb'
export const PIN_TEXT_CLASS = 'search-map-pin-text'
export const PIN_NAME_CLASS = 'search-map-pin-name'
export const PIN_DETAIL_CLASS = 'search-map-pin-detail'
export const CLUSTER_CLASS = 'search-map-cluster'

/** Lucide's "package" (the placeholder of the rows too), drawn where a material has no picture. */
const PLACEHOLDER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/>' +
  '<path d="M12 22V12"/><polyline points="3.29 7 12 12 20.71 7"/><path d="m7.5 4.27 9 5.15"/></svg>'

/** Pointer and keyboard focus on a marker point at its result(s) (`useHoverSync`). */
export type PointHandlers = { enter: () => void; leave: () => void }

const listenPointing = (element: HTMLElement, handlers?: PointHandlers) => {
  if (!handlers) {
    return
  }
  element.addEventListener('mouseenter', handlers.enter)
  element.addEventListener('focus', handlers.enter)
  element.addEventListener('mouseleave', handlers.leave)
  element.addEventListener('blur', handlers.leave)
}

const span = (className: string, text?: string | null) => {
  const element = document.createElement('span')
  element.className = className
  if (text) {
    element.textContent = text
  }

  return element
}

/** The thumbnail of a pin: the picture over the placeholder, which shows should it fail. */
const pinThumb = (picture: string | null): HTMLSpanElement => {
  const thumb = span(PIN_THUMB_CLASS)
  thumb.innerHTML = PLACEHOLDER_SVG
  if (picture) {
    const image = document.createElement('img')
    image.alt = ''
    image.decoding = 'async'
    image.loading = 'lazy'
    image.addEventListener('error', () => image.remove())
    image.src = picture
    thumb.append(image)
  }

  return thumb
}

/**
 * A result's pin, a small card: its picture, its name (cut short), then its price — led, with
 * dates, by what is free then ("16/40 · Free"), or at one place of a spread material by its
 * units there ("10 here · Free"). All of it decorative: the button is named "name, 24
 * available, Free" (with dates, "name, 16 available out of 40, Free"; spread, "name — pickup
 * place 1 of 2: 10 available, Free"), which its tooltip shows too. Opens the result — but for a touch on a folded pin, which has
 * no hover to tell what it is: the first tap unfolds it (`data-peeked`, until the pointer or
 * the focus leaves it), the next opens.
 */
export const pinElement = (
  pin: ResultPinProperties,
  onClick: (button: HTMLButtonElement) => void,
  pointing?: PointHandlers
): HTMLButtonElement => {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = PIN_CLASS
  const text = span(PIN_TEXT_CLASS)
  text.append(span(PIN_NAME_CLASS, pin.shortName))
  if (pin.detail) {
    text.append(span(PIN_DETAIL_CLASS, pin.detail))
  }
  const presentation = [pinThumb(pin.picture ?? null), text]
  presentation.forEach((part) => part.setAttribute('aria-hidden', 'true'))
  button.append(...presentation)
  button.setAttribute('aria-label', pin.ariaLabel)
  // The whole name as a tooltip: which place of a spread material, the name the card cuts.
  // Equal to the name, browsers do not say it twice as a description.
  button.title = pin.ariaLabel
  button.setAttribute('aria-haspopup', 'dialog')
  button.dataset.slug = pin.slug
  // Which pickup place it stands for: the hover card names it (`MapHoverCard`).
  button.dataset.pinId = pin.id
  button.dataset.relation = pin.relation
  if (pin.coverage && pin.coverage !== 'none') {
    button.dataset.coverage = pin.coverage
  }
  button.dataset.testid = 'search-map-pin'
  keepButtonRole(button)
  stopMapGestures(button)
  listenPointing(button, pointing)
  let peeking = false
  button.addEventListener('pointerdown', (event) => {
    peeking =
      event.pointerType === 'touch' && button.matches(FOLDED_PIN_SELECTOR)
  })
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    if (peeking) {
      peeking = false
      button.dataset.peeked = 'true'

      return
    }
    onClick(button)
  })
  const unpeek = () => delete button.dataset.peeked
  // A touch elsewhere sends the pin a mouseleave (the browsers' compatibility mouse events).
  button.addEventListener('mouseleave', unpeek)
  button.addEventListener('blur', unpeek)

  return button
}

/** A group of nearby pins: its count, named "N results here"; zooms in on it (or lists it). */
export const clusterElement = (
  count: number,
  label: string,
  onClick: (button: HTMLButtonElement) => void
): HTMLButtonElement => {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = CLUSTER_CLASS
  button.textContent = String(count)
  button.setAttribute('aria-label', label)
  button.dataset.testid = 'search-map-cluster'
  keepButtonRole(button)
  stopMapGestures(button)
  button.addEventListener('click', (event) => {
    event.stopPropagation()
    onClick(button)
  })

  return button
}

/** Results sharing one pickup place, as a named list of buttons (the popup of their group). */
export const placeListElement = (
  pins: ReadonlyArray<ResultPinProperties>,
  label: string,
  onPick: (pin: ResultPinProperties) => void
): HTMLUListElement => {
  const list = document.createElement('ul')
  list.setAttribute('aria-label', label)
  for (const pin of pins) {
    const item = document.createElement('li')
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = pin.ariaLabel
    button.setAttribute('aria-haspopup', 'dialog')
    button.dataset.testid = 'search-map-place-result'
    button.addEventListener('click', () => onPick(pin))
    item.appendChild(button)
    list.appendChild(item)
  }

  return list
}
