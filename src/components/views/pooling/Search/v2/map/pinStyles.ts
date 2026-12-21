import { focusRing } from '@/components/molecules/Map/markerButtons'

import { PIN_EDGE_ATTRIBUTE } from './pinEdges'
import {
  CLUSTER_CLASS,
  FOLDED_PIN_SELECTOR,
  PIN_CLASS,
  PIN_DETAIL_CLASS,
  PIN_NAME_CLASS,
  PIN_TEXT_CLASS,
  PIN_THUMB_CLASS,
} from './pinElements'
import { POINTING_ATTRIBUTE } from './pointedMarkers'

/**
 * Look of the markers of the results (`pinElements.ts`), for the `css` of the map container:
 * theme tokens only, so the brand colour of a white-label network and the dark mode apply.
 *
 * The engine places a marker with an inline `transform` on its element, which overrides any
 * `transform` of the stylesheet: a pin grows by its layout (thumbnail and padding), and moves
 * sideways with the `translate` property, which composes with the engine's transform.
 */

/** Side of a pin's thumbnail (CSS px): the whole of the pin once folded. */
export const PIN_THUMB_SIZE = 38
/** The thumbnail of a raised pin (pointed at, selected, hovered or focused). */
const PIN_THUMB_RAISED_SIZE = PIN_THUMB_SIZE + 4
const PIN_BORDER = 2
const PIN_PADDING = 3
/** Centre of the thumbnail from the side of the card it sits on: the point of an edge pin. */
const PIN_THUMB_CENTRE = PIN_BORDER + PIN_PADDING + PIN_THUMB_SIZE / 2

const pill = {
  borderWidth: '2px',
  borderStyle: 'solid',
  borderColor: 'fg',
  rounded: 'full',
  fontWeight: 'bold',
  whiteSpace: 'nowrap',
  boxShadow: 'md',
  lineHeight: '1.2',
} as const

/** A pin pointed at, selected, hovered or focused: unfolded, raised, framed in the brand. */
const PIN_RAISED = `&:hover, &:focus-visible, &[data-selected=true], &[data-pointed=true]`
// On the engine's own container (`watchPinDensity`), inside the region that wears this css.
const PIN_FOLDED = `& ${FOLDED_PIN_SELECTOR}`
/**
 * While a result is pointed at (`POINTING_ATTRIBUTE`, on the engine's container), the markers of
 * the others: they step back a little, so that its pins — one per pickup place — read as one.
 */
const MARKER_ASIDE = `& [data-${POINTING_ATTRIBUTE}=true] :is(.${PIN_CLASS}, .${CLUSTER_CLASS}):not([data-pointed=true]):not([data-selected=true]):not(:hover):not(:focus-visible)`

export const searchMapCss = {
  /*
   * A pin: a small card hanging above its point — the thumbnail in a ring, the name and the
   * price beside it — that grows a little and takes the brand border when pointed at.
   */
  [`& .${PIN_CLASS}`]: {
    zIndex: 1,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 2,
    // Half of it is the reach of `pinEdges.ts`, which keeps a card inside the map's sides.
    // As wide on a phone: narrower, a name kept whole (`PIN_NAME_MAX`) was cut again.
    maxW: '13rem',
    // The map is physical, so are the sides of its pins: physical paddings, not logical ones.
    py: `${PIN_PADDING}px`,
    pl: `${PIN_PADDING}px`,
    pr: 3,
    bg: 'bg.panel',
    color: 'fg',
    borderWidth: `${PIN_BORDER}px`,
    borderStyle: 'solid',
    borderColor: 'border.emphasized',
    rounded: 'full',
    boxShadow: 'md',
    textAlign: 'start',
    cursor: 'pointer',
    transition:
      'padding 0.12s, border-color 0.12s, box-shadow 0.12s, translate 0.12s, filter 0.12s',
    _motionReduce: { transition: 'none' },
    '& > *': { pointerEvents: 'none' },
    // Near a side of the map (`pinEdges.ts`): laid from the point inwards, the thumbnail on
    // the point, so that the card never leaves the map.
    [`&[data-${PIN_EDGE_ATTRIBUTE}=left]`]: {
      translate: `calc(50% - ${PIN_THUMB_CENTRE}px) 0`,
    },
    [`&[data-${PIN_EDGE_ATTRIBUTE}=right]`]: {
      flexDirection: 'row-reverse',
      pl: 3,
      pr: `${PIN_PADDING}px`,
      translate: `calc(-50% + ${PIN_THUMB_CENTRE}px) 0`,
    },
    [`& .${PIN_THUMB_CLASS}`]: {
      position: 'relative',
      flex: 'none',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: `${PIN_THUMB_SIZE}px`,
      height: `${PIN_THUMB_SIZE}px`,
      rounded: 'full',
      overflow: 'hidden',
      bg: 'bg.muted',
      color: 'fg.subtle',
      borderWidth: '2px',
      borderStyle: 'solid',
      borderColor: 'bg.panel',
      boxShadow: 'sm',
      transition: 'width 0.12s, height 0.12s',
      _motionReduce: { transition: 'none' },
      '& svg': { width: '18px', height: '18px' },
      '& img': {
        position: 'absolute',
        inset: 0,
        width: 'full',
        height: 'full',
        objectFit: 'cover',
      },
    },
    [`& .${PIN_TEXT_CLASS}`]: {
      display: 'flex',
      flexDirection: 'column',
      minW: 0,
      overflow: 'hidden',
      lineHeight: '1.25',
    },
    // Both lines end in an ellipsis within the card: on a phone the room is the name's.
    [`& .${PIN_NAME_CLASS}, & .${PIN_DETAIL_CLASS}`]: {
      minW: 0,
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
    },
    [`& .${PIN_NAME_CLASS}`]: {
      textStyle: 'sm',
      fontWeight: 'bold',
    },
    [`& .${PIN_DETAIL_CLASS}`]: {
      textStyle: 'xs',
      color: 'fg.muted',
    },
    // Yours and co-managed: the ring of the thumbnail says it (the row's badge does too).
    [`&[data-relation=own] .${PIN_THUMB_CLASS}`]: {
      borderColor: 'brand.solid',
    },
    [`&[data-relation=coManaged] .${PIN_THUMB_CLASS}`]: {
      borderColor: 'blue.solid',
    },
    // Availability at the searched dates, in the colours of the rows' pills.
    [`&[data-coverage=covers] .${PIN_DETAIL_CLASS}`]: { color: 'green.fg' },
    [`&[data-coverage=partial] .${PIN_DETAIL_CLASS}`]: { color: 'yellow.fg' },
    [`&[data-coverage=unavailable] .${PIN_DETAIL_CLASS}`]: { color: 'red.fg' },
    // Raised: a little bigger (a larger thumbnail, more padding), in the brand.
    [PIN_RAISED]: {
      borderColor: 'brand.solid',
      boxShadow: 'lg',
      py: `${PIN_PADDING + 1}px`,
      [`& .${PIN_THUMB_CLASS}`]: {
        width: `${PIN_THUMB_RAISED_SIZE}px`,
        height: `${PIN_THUMB_RAISED_SIZE}px`,
      },
    },
    '&:focus-visible': focusRing,
  },
  // Zoomed out (`pinDensity.ts`): the thumbnail alone, until pointed at — a round pin
  // centred on its point, whatever side it is near.
  [PIN_FOLDED]: {
    p: 0,
    translate: '0 0',
    [`& .${PIN_TEXT_CLASS}`]: { display: 'none' },
    [`& .${PIN_THUMB_CLASS}`]: { boxShadow: 'none' },
  },
  [`& .${CLUSTER_CLASS}`]: {
    ...pill,
    zIndex: 1,
    bg: 'bg.inverted',
    color: 'fg.inverted',
    textStyle: 'sm',
    minW: '10',
    minH: '10',
    px: 2,
    cursor: 'pointer',
    transition: 'transform 0.12s, filter 0.12s',
    _motionReduce: { transition: 'none' },
    boxShadow: '0 0 0 4px var(--chakra-colors-brand-solid)',
    '&:hover': { transform: 'scale(1.08)' },
    // A result of the group is pointed at in the list.
    '&[data-pointed=true]': {
      transform: 'scale(1.15)',
      boxShadow:
        '0 0 0 4px var(--chakra-colors-brand-solid), 0 0 0 7px var(--chakra-colors-fg)',
    },
    '&:focus-visible': { ...focusRing, outlineOffset: '4px' },
  },
  /*
   * Clearly set aside, yet legible: faded, their pictures greyed, and their text in `fg`
   * rather than the muted or availability colours, which would fall under AA contrast once
   * faded on the light and the dark map alike. Faded by a filter: the engine writes an inline
   * `opacity` on every marker (its occlusion), which a stylesheet's `opacity` never beats.
   */
  [MARKER_ASIDE]: {
    filter: 'opacity(0.6)',
    [`& .${PIN_THUMB_CLASS}`]: { filter: 'grayscale(1)' },
    [`& .${PIN_DETAIL_CLASS}`]: { color: 'fg' },
  },
} as const
