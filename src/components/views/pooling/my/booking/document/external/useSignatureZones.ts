import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'

import {
  createSignatureZonesState,
  signatureZonesReducer,
  type SignatureZonesState,
} from './signatureZonesReducer'
import {
  type PercentPoint,
  type SignatureFieldLayout,
  type ZoneId,
  zonesToLayout,
} from './signatureZonesUtils'

type UseSignatureZonesOptions = {
  required: ZoneId[]
  /** 0 while the document is loading. */
  numPages: number
  /** Layout remembered by the community, applied once the page count is known. */
  suggestedLayout?: unknown
}

export type UseSignatureZonesResult = SignatureZonesState & {
  layout: SignatureFieldLayout
  complete: boolean
  select: (id: ZoneId | null) => void
  placeAt: (point: PercentPoint) => void
  move: (id: ZoneId, x: number, y: number) => void
  nudge: (id: ZoneId, dx: number, dy: number) => void
  resize: (id: ZoneId, dw: number, dh: number) => void
  resizeTo: (id: ZoneId, w: number, h: number) => void
  setPage: (page: number) => void
  remove: (id: ZoneId) => void
}

export const useSignatureZones = ({
  required,
  numPages,
  suggestedLayout,
}: UseSignatureZonesOptions): UseSignatureZonesResult => {
  const [state, dispatch] = useReducer(
    signatureZonesReducer,
    { required, numPages },
    createSignatureZonesState
  )

  const prefilled = useRef(false)
  useEffect(() => {
    dispatch({ type: 'setNumPages', numPages })
    // Pages are unknown until pdf.js loads: prefilling earlier would drop every zone.
    if (numPages > 0 && !prefilled.current && suggestedLayout) {
      prefilled.current = true
      dispatch({ type: 'prefill', layout: suggestedLayout })
    }
  }, [numPages, suggestedLayout])

  const select = useCallback(
    (id: ZoneId | null) => dispatch({ type: 'select', id }),
    []
  )
  const placeAt = useCallback(
    (point: PercentPoint) => dispatch({ type: 'placeAt', point }),
    []
  )
  const move = useCallback(
    (id: ZoneId, x: number, y: number) => dispatch({ type: 'move', id, x, y }),
    []
  )
  const nudge = useCallback(
    (id: ZoneId, dx: number, dy: number) =>
      dispatch({ type: 'nudge', id, dx, dy }),
    []
  )
  const resize = useCallback(
    (id: ZoneId, dw: number, dh: number) =>
      dispatch({ type: 'resize', id, dw, dh }),
    []
  )
  const resizeTo = useCallback(
    (id: ZoneId, w: number, h: number) =>
      dispatch({ type: 'resizeTo', id, w, h }),
    []
  )
  const setPage = useCallback(
    (page: number) => dispatch({ type: 'setPage', page }),
    []
  )
  const remove = useCallback(
    (id: ZoneId) => dispatch({ type: 'remove', id }),
    []
  )

  const { layout, complete } = useMemo(
    () => zonesToLayout(state.zones, state.required),
    [state.zones, state.required]
  )

  return {
    ...state,
    layout,
    complete,
    select,
    placeAt,
    move,
    nudge,
    resize,
    resizeTo,
    setPage,
    remove,
  }
}
