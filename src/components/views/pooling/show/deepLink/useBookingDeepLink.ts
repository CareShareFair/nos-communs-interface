import { useQueryStates } from 'nuqs'
import { useCallback, useMemo } from 'react'

import { useAuth } from '@/auth/useAuth'
import { administeredCircles } from '@/components/views/pooling/Search/v2/context/forWho'

import {
  bookingDeepLinkParsers,
  type BookingForTarget,
  type DeepLinkSelection,
  deepLinkSelection,
  resolveBookingFor,
} from './bookingDeepLink'

export type BookingDeepLink = {
  /** `book=1`: open the period step as soon as the page allows it. */
  book: boolean
  /** Dates and quantity to open the calendar on; null without any in the link. */
  selection: DeepLinkSelection | null
  /** Who books; null without `for` (the current context books). */
  target: BookingForTarget | null
  /** Drop `book=1` once the step is open, so Back or a remount does not reopen it. */
  consumeBook: () => void
}

/**
 * The booking prepared by the link of the material page (`?book=1&start=&end=&qty=&for=`,
 * COM-274), read with nuqs. Nothing here changes the page: `BookingDeepLinkLauncher` acts on
 * `book` and `target`, the booking flow opens on `selection`.
 */
export const useBookingDeepLink = (): BookingDeepLink => {
  const [params, setParams] = useQueryStates(bookingDeepLinkParsers)
  const { user } = useAuth()
  const administered = useMemo(() => administeredCircles(user), [user])

  const { start, end, qty } = params
  const selection = useMemo(
    () => deepLinkSelection({ start, end, qty }),
    [start, end, qty]
  )
  const target = useMemo(
    () => resolveBookingFor(params.for, administered, user?.id),
    [params.for, administered, user?.id]
  )
  const consumeBook = useCallback(() => {
    void setParams({ book: null }, { history: 'replace' })
  }, [setParams])

  return { book: params.book, selection, target, consumeBook }
}
