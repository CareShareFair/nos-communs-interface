import {
  clampRect,
  DEFAULT_SIZES,
  defaultRectAt,
  layoutToZones,
  type PercentPoint,
  type Rect,
  type ZoneId,
  zoneKind,
  type Zones,
} from './signatureZonesUtils'

export type SignatureZonesState = {
  zones: Zones
  /** Zone the next click (or Enter) on the page places. */
  active: ZoneId | null
  page: number
  numPages: number
  required: ZoneId[]
  /** Set by user edits only (not prefill), to confirm before closing the dialog. */
  touched: boolean
}

export type SignatureZonesAction =
  | { type: 'select'; id: ZoneId | null }
  | { type: 'placeAt'; point: PercentPoint }
  /** Absolute position: a drag dispatches start position + pointer delta, so no drift at the edges. */
  | { type: 'move'; id: ZoneId; x: number; y: number }
  /** Relative step, for the arrow keys. */
  | { type: 'nudge'; id: ZoneId; dx: number; dy: number }
  /** Relative step from the top-left corner, for Alt + arrow keys. */
  | { type: 'resize'; id: ZoneId; dw: number; dh: number }
  /** Absolute size from the top-left corner, for the resize handle. */
  | { type: 'resizeTo'; id: ZoneId; w: number; h: number }
  | { type: 'setPage'; page: number }
  | { type: 'remove'; id: ZoneId }
  /** Remembered layout of the community; never overwrites a zone already placed. */
  | { type: 'prefill'; layout: unknown }
  | { type: 'setNumPages'; numPages: number }

const clampPage = (page: number, numPages: number) =>
  Math.min(Math.max(Math.trunc(page) || 1, 1), Math.max(numPages, 1))

const firstUnplaced = (zones: Zones, required: readonly ZoneId[]) =>
  required.find((id) => !zones[id]) ?? null

/** Next unplaced zone after `from`, wrapping around, so placing flows through the list. */
const nextUnplaced = (
  zones: Zones,
  required: readonly ZoneId[],
  from: ZoneId
) => {
  const start = required.indexOf(from)
  const ordered = [
    ...required.slice(start + 1),
    ...required.slice(0, start + 1),
  ]
  return firstUnplaced(zones, ordered)
}

/** Keeps an active zone still to place, otherwise picks the first one missing. */
const settleActive = (state: SignatureZonesState): SignatureZonesState =>
  state.active && !state.zones[state.active]
    ? state
    : { ...state, active: firstUnplaced(state.zones, state.required) }

export const createSignatureZonesState = ({
  required,
  numPages,
  zones = {},
}: {
  required: ZoneId[]
  numPages: number
  zones?: Zones
}): SignatureZonesState => ({
  zones,
  active: firstUnplaced(zones, required),
  page: 1,
  numPages,
  required,
  touched: false,
})

const updateZone = (
  state: SignatureZonesState,
  id: ZoneId,
  update: (rect: Rect) => Rect
): SignatureZonesState => {
  const rect = state.zones[id]
  if (!rect) return state
  return {
    ...state,
    zones: { ...state.zones, [id]: clampRect(update(rect)) },
    touched: true,
  }
}

/** Grows or shrinks from the top-left corner, stopping at the page edge rather than shifting. */
const resizeFromCorner = (rect: Rect, w: number, h: number): Rect => ({
  ...rect,
  w: Math.min(w, 100 - rect.x),
  h: Math.min(h, 100 - rect.y),
})

export const signatureZonesReducer = (
  state: SignatureZonesState,
  action: SignatureZonesAction
): SignatureZonesState => {
  switch (action.type) {
    case 'select':
      if (action.id !== null && !state.required.includes(action.id))
        return state
      return { ...state, active: action.id }

    case 'placeAt': {
      const { active } = state
      if (!active) return state
      const size = state.zones[active] ?? DEFAULT_SIZES[zoneKind(active)]
      const zones = {
        ...state.zones,
        [active]: defaultRectAt(action.point, size, state.page),
      }
      return {
        ...state,
        zones,
        active: nextUnplaced(zones, state.required, active),
        touched: true,
      }
    }

    case 'move':
      return updateZone(state, action.id, (rect) => ({
        ...rect,
        x: action.x,
        y: action.y,
      }))

    case 'nudge':
      return updateZone(state, action.id, (rect) => ({
        ...rect,
        x: rect.x + action.dx,
        y: rect.y + action.dy,
      }))

    case 'resize':
      return updateZone(state, action.id, (rect) =>
        resizeFromCorner(rect, rect.w + action.dw, rect.h + action.dh)
      )

    case 'resizeTo':
      return updateZone(state, action.id, (rect) =>
        resizeFromCorner(rect, action.w, action.h)
      )

    case 'setPage':
      return { ...state, page: clampPage(action.page, state.numPages) }

    case 'remove': {
      if (!state.zones[action.id]) return state
      const { [action.id]: _removed, ...zones } = state.zones
      return { ...state, zones, active: action.id, touched: true }
    }

    case 'prefill': {
      const remembered = layoutToZones(action.layout, state.numPages)
      const additions = state.required.filter(
        (id) => remembered[id] && !state.zones[id]
      )
      if (additions.length === 0) return state
      const zones = { ...state.zones }
      for (const id of additions) zones[id] = remembered[id]
      return settleActive({ ...state, zones })
    }

    case 'setNumPages': {
      // Dispatched on every effect run of the hook: an unchanged count must not re-render.
      if (action.numPages === state.numPages) return state
      const zones = Object.fromEntries(
        Object.entries(state.zones).filter(
          ([, rect]) => rect.page <= action.numPages
        )
      ) as Zones
      return settleActive({
        ...state,
        zones,
        numPages: action.numPages,
        page: clampPage(state.page, action.numPages),
      })
    }
  }
}
