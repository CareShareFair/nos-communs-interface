import type { TFunction } from 'i18next'

import { messageIsBookingInsuranceRequired } from '@/utils/bookingInsuranceGraphqlError'
import { graphqlErrorMessages } from '@/utils/graphqlErrorMessages'

/** The message to show when sending a booking (the `apply` transition) fails. */
export const getApplyErrorMessage = (error: unknown, t: TFunction): string => {
  // The API's codes are translated here; any other GraphQL message is already a sentence.
  const [first] = graphqlErrorMessages(error)
  const message =
    first ??
    (error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : undefined)

  if (messageIsBookingInsuranceRequired(message)) {
    return t('pooling.booking.insuranceRequired.description')
  }
  if (message === 'BOOKING_PRICE_ABOVE_ESTIMATE') {
    return t('pooling.show.booking.summary.owner.price.tooHigh')
  }
  return message || t('pooling.booking.create.notEnoughInstances')
}
