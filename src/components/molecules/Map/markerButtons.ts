/**
 * DOM helpers of the HTML markers of a map (the engine positions plain elements, so they are built
 * by hand): the results of the search (`pinElements.ts`) and the seats of communities
 * (`seats/seatElement.ts`).
 */

/** Keep a press on a marker from starting a drag of the map under it. */
export const stopMapGestures = (element: HTMLElement) => {
  element.addEventListener('pointerdown', (event) => event.stopPropagation())
  element.addEventListener('mousedown', (event) => event.stopPropagation())
}

/**
 * An engine may give a marker element without a role `role="img"` (Mapbox does), which would
 * announce a button as a picture: a marker that is a button says so, and is left alone.
 */
export const keepButtonRole = (button: HTMLButtonElement) => {
  button.setAttribute('role', 'button')
}

/** The focus ring of the markers and of their popups' buttons (theme tokens). */
export const focusRing = {
  outline: '3px solid',
  outlineColor: 'brand.border',
  outlineOffset: '2px',
} as const
