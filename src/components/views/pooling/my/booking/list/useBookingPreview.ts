import { useCallback, useRef } from 'react'

import { useSearchParams } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

const PARAM = 'preview'

/**
 * The booking previewed beside the list lives in the URL (`?preview=<id>`): it survives a reload
 * and can be shared. Opening and closing it neither scrolls the list nor piles up history
 * entries; the row that opened it gets the focus back on close.
 */
const STAY = { replace: true, preventScrollReset: true }

export function useBookingPreview() {
  const [searchParams, setSearchParams] = useSearchParams()
  const triggerRef = useRef<HTMLElement | null>(null)
  const bookingId = searchParams.get(PARAM)
  // Once closed, the id is gone from the URL: keep the last one to find its row again.
  const lastIdRef = useRef<string | null>(null)
  if (bookingId) lastIdRef.current = bookingId

  const open = useCallback(
    (iri: string, trigger: HTMLElement | null) => {
      triggerRef.current = trigger
      setSearchParams((params) => {
        params.set(PARAM, extractIdFromIri(iri))
        return params
      }, STAY)
    },
    [setSearchParams]
  )

  const close = useCallback(() => {
    setSearchParams((params) => {
      params.delete(PARAM)
      return params
    }, STAY)
  }, [setSearchParams])

  const finalFocusEl = useCallback(() => {
    if (triggerRef.current?.isConnected) return triggerRef.current
    const id = lastIdRef.current
    return id
      ? document.querySelector<HTMLElement>(
          `[data-booking-row="${CSS.escape(id)}"]`
        )
      : null
  }, [])

  return { bookingId, open, close, finalFocusEl }
}
