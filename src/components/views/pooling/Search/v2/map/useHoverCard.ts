import type { Map as MapLibreMap } from 'maplibre-gl'
import { useEffect, useLayoutEffect, useReducer, useRef } from 'react'

import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

import { placeCard } from './hoverCardGeometry'
import {
  BORDER,
  cardReducer,
  INITIAL_CARD,
  measure,
  measureSettled,
  MORPH_DURATION,
  PIN_CARD_WIDTH,
  SEAT_CARD_WIDTH,
} from './hoverCardMorph'
import { createHoverIntent, type HoverIntent } from './hoverIntent'
import type { HoverStore } from './useHoverSync'

/**
 * The state of the hover card of the map (`MapHoverCard`): which marker it grows from (as
 * `hoverIntent.ts` decides), the phase of its morphing and the box it grows to, measured
 * once its content is laid out (`cardReducer`). It folds back onto where the marker is when
 * folding starts, and each opening starts afresh from its own marker. A click on the card does what a click on its marker does,
 * and the pointer over the card of a pin keeps its row framed (`useHoverSync`).
 */
export const useHoverCard = ({
  region,
  map,
  hover,
  resetKey,
}: {
  region: HTMLElement | null
  map: MapLibreMap | null
  hover: HoverStore | null
  /** A change (new results, whose markers are rebuilt) folds the card at once. */
  resetKey: unknown
}) => {
  const [{ shown, phase, to, key }, dispatch] = useReducer(
    cardReducer,
    INITIAL_CARD
  )
  const cardRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const intentRef = useRef<HoverIntent | null>(null)
  const foldRef = useRef<number | null>(null)
  // The marker the card stands for, read when it folds (outside of React's render).
  const shownRef = useRef(shown)
  useLayoutEffect(() => {
    shownRef.current = shown
  }, [shown])

  useEffect(() => {
    if (!region || !map) {
      return
    }
    const clearFold = () => {
      if (foldRef.current !== null) {
        window.clearTimeout(foldRef.current)
        foldRef.current = null
      }
    }
    const intent = createHoverIntent(region, (target, { instant }) => {
      clearFold()
      if (target) {
        dispatch({ type: 'open', shown: measure(target, region) })
      } else if (instant || prefersReducedMotion()) {
        dispatch({ type: 'gone' })
      } else {
        const folding = shownRef.current?.target
        dispatch({
          type: 'fold',
          back:
            folding && folding.element.isConnected
              ? measureSettled(folding, region)
              : null,
        })
        foldRef.current = window.setTimeout(() => {
          foldRef.current = null
          dispatch({ type: 'gone' })
        }, MORPH_DURATION)
      }
    })
    intentRef.current = intent
    // The markers travel with the map: a card left behind would point at nothing.
    const fold = () => intent.close(true)
    map.on('movestart', fold)

    return () => {
      map.off('movestart', fold)
      intent.destroy()
      intentRef.current = null
      clearFold()
      dispatch({ type: 'gone' })
    }
  }, [region, map])

  // New results: their markers are rebuilt, the card goes with the old ones.
  useEffect(() => () => intentRef.current?.close(true), [resetKey])

  // The card laid out at its full width (hidden in the shell), its height read, then grown:
  // the start styles are applied before, so the browser transitions from them.
  useLayoutEffect(() => {
    if (!shown || phase !== 'from' || !region || !bodyRef.current) {
      return
    }
    const width = shown.target.kind === 'pin' ? PIN_CARD_WIDTH : SEAT_CARD_WIDTH
    const height = bodyRef.current.offsetHeight + 2 * BORDER
    dispatch({
      type: 'grow',
      to: placeCard(
        shown.from,
        { width, height },
        {
          width: region.clientWidth,
          height: region.clientHeight,
        }
      ),
    })
  }, [shown, phase, region])

  // A click does what the marker does; the pointer over the card keeps its row framed.
  useEffect(() => {
    const card = cardRef.current
    if (!shown || !card) {
      return
    }
    const { element, kind } = shown.target
    const slug = element.dataset.slug ?? ''
    const onClick = () => {
      intentRef.current?.close(true)
      element.click()
    }
    const point = () => kind === 'pin' && hover?.enter(slug, 'map')
    const release = () => kind === 'pin' && hover?.leave(slug, 'map')
    card.addEventListener('click', onClick)
    card.addEventListener('mouseover', point)
    card.addEventListener('mouseleave', release)

    return () => {
      card.removeEventListener('click', onClick)
      card.removeEventListener('mouseover', point)
      card.removeEventListener('mouseleave', release)
    }
  }, [shown, hover])

  return { shown, phase, to, key, cardRef, bodyRef }
}
