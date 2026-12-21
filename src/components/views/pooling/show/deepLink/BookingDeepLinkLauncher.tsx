import { Alert } from '@chakra-ui/react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

import { useContext } from '@/hooks/useContext'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import { useTracking } from '@/hooks/useTracking'

import { isTargetContext } from './bookingDeepLink'
import type { BookingDeepLink } from './useBookingDeepLink'

type Props = {
  deepLink: BookingDeepLink
  materialId: string
  /** The current context may start a booking of this material (the page shows its button). */
  canBook: boolean
  /** Opens the period step, through the same checks as the page's booking button. */
  onOpenBooking: () => void
}

/**
 * Acts on a booking link (`?book=1&for=`, COM-274), once:
 *
 * 1. `for` names someone else than the current context: switch the global context to it, as
 *    the page's `BorrowContextSwitcher` does — legitimate here, since the user asked to book
 *    for them. A circle I do not administer falls back to myself, and a notice says so.
 * 2. Then, when the page lets this context book the material, open the period step and drop
 *    `book=1` from the URL.
 *
 * Without `book=1` it only shows the notice; without `for` it never touches the context.
 */
export const BookingDeepLinkLauncher = ({
  deepLink,
  materialId,
  canBook,
  onOpenBooking,
}: Props) => {
  const { t } = useTranslation()
  const { contextIri, isUser } = useContext()
  const { switchContext, isSwitching } = useSwitchContext()
  const { captureEvent } = useTracking()
  const { book, target, selection, consumeBook } = deepLink
  const switchedRef = useRef(false)
  const openedRef = useRef(false)

  const inTargetContext =
    !target || isTargetContext(target, { contextIri, isUser })

  useEffect(() => {
    if (!book || !target || inTargetContext || isSwitching) return
    if (switchedRef.current) return
    switchedRef.current = true
    const name = target.kind === 'circle' ? target.name : null
    // A failure toasts in `useSwitchContext`; the page then stays as it is.
    switchContext(target.iri, name).catch(() => undefined)
  }, [book, target, inTargetContext, isSwitching, switchContext])

  useEffect(() => {
    if (!book || !inTargetContext || isSwitching || !canBook) return
    if (openedRef.current) return
    openedRef.current = true
    captureEvent('booking_deep_link_opened', {
      material_id: materialId,
      for: target?.kind ?? null,
      has_dates: Boolean(selection?.startDate),
      quantity: selection?.quantity ?? null,
    })
    onOpenBooking()
    consumeBook()
  }, [
    book,
    inTargetContext,
    isSwitching,
    canBook,
    captureEvent,
    materialId,
    target?.kind,
    selection,
    onOpenBooking,
    consumeBook,
  ])

  if (target?.kind !== 'rejected') {
    return null
  }

  return (
    <Alert.Root status="info" my={3} data-testid="booking-deep-link-for-me">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>
          {t('pooling.material.bookingDeepLink.forMe.title')}
        </Alert.Title>
        <Alert.Description>
          {t('pooling.material.bookingDeepLink.forMe.description')}
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
  )
}
