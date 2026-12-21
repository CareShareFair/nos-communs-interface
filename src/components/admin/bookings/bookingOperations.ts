import type {
  OperationRequest,
  OperationTarget,
} from '../operations/operationPlans'
import type { AdminBookingListRow } from './adminBookingListRow'

export const bookingTargetOf = (
  booking: AdminBookingListRow
): OperationTarget => ({
  id: booking.id,
  label: booking.material?.name ?? booking.slug,
})

/**
 * The reminders a booking offers: the owner of a request still unanswered, the borrower of a
 * confirmed booking (the server checks that its end has passed and that it is not returned).
 */
export function bookingReminders(
  status: string | null | undefined
): ('booking.remind_owner' | 'booking.remind_return')[] {
  if (status === 'pending') return ['booking.remind_owner']
  if (status === 'confirmed') return ['booking.remind_return']
  return []
}

export const bookingReminderRequest = (
  op: 'booking.remind_owner' | 'booking.remind_return',
  booking: AdminBookingListRow
): OperationRequest => ({ op, targets: [bookingTargetOf(booking)] })
