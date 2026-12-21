/**
 * Geometry of the hover card of the map (`MapHoverCard`): where the marker sits in the map,
 * and where the larger card it grows into lands. Pure, in CSS px of the map region.
 */

export type Box = { left: number; top: number; width: number; height: number }
export type Size = { width: number; height: number }

/** Room kept between a card and the sides of the map. */
export const CARD_MARGIN = 8

/** The box of `element` relative to the box of `origin` (both read from the layout). */
export const relativeBox = (element: Element, origin: Element): Box => {
  const box = element.getBoundingClientRect()
  const from = origin.getBoundingClientRect()

  return {
    left: box.left - from.left,
    top: box.top - from.top,
    width: box.width,
    height: box.height,
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(value, Math.max(min, max)))

/**
 * Where a card of `size` grown from `anchor` lands in a map of `bounds`: centred on the
 * marker, growing upwards from its bottom (a pin hangs above its point) — downwards from its
 * top when there is no room above — and kept `margin` px inside every side of the map,
 * shrunk to fit a map narrower or lower than the card.
 */
export const placeCard = (
  anchor: Box,
  size: Size,
  bounds: Size,
  margin = CARD_MARGIN
): Box => {
  const width = Math.max(0, Math.min(size.width, bounds.width - 2 * margin))
  const height = Math.max(0, Math.min(size.height, bounds.height - 2 * margin))
  const centre = anchor.left + anchor.width / 2
  const left = clamp(centre - width / 2, margin, bounds.width - margin - width)
  const above = anchor.top + anchor.height - height
  const top = clamp(
    above >= margin ? above : anchor.top,
    margin,
    bounds.height - margin - height
  )

  return { left, top, width, height }
}

/** `box` moved by `dx`, `dy`: a part of the marker relative to the card that covers it. */
export const offsetBox = (box: Box, dx: number, dy: number): Box => ({
  ...box,
  left: box.left + dx,
  top: box.top + dy,
})

/** The inline geometry of a box (`left`, `top`, `width`, `height`, in px). */
export const boxStyle = ({ left, top, width, height }: Box) => ({
  left: `${left}px`,
  top: `${top}px`,
  width: `${width}px`,
  height: `${height}px`,
})
