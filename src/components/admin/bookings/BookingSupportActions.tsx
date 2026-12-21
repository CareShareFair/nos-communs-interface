import { Button, HStack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBellRing, LuMessageSquareText } from 'react-icons/lu'

import { OperationBatchDialog } from '../operations/OperationBatchDialog'
import type { OperationRequest } from '../operations/operationPlans'
import { SupportMessageDialog } from '../operations/SupportMessageDialog'
import { useSupportMessage } from '../operations/useSupportMessage'
import type { AdminBookingListRow } from './adminBookingListRow'
import { bookingReminderRequest, bookingReminders } from './bookingOperations'

/**
 * What the admin may do with a booking (never change its status): remind the owner of an
 * unanswered request, remind the borrower to return, write to the parties. `onDone` runs once
 * something was sent (the history is read again).
 */
export function BookingSupportActions({
  booking,
  onDone,
}: {
  booking: AdminBookingListRow
  onDone: () => void
}) {
  const { t } = useTranslation()
  const [request, setRequest] = useState<OperationRequest | null>(null)
  const [writing, setWriting] = useState(false)
  const message = useSupportMessage(
    'booking.message_parties',
    'message',
    onDone
  )

  return (
    <>
      <HStack gap="2" wrap="wrap">
        {bookingReminders(booking.status).map((op) => (
          <Button
            key={op}
            size="xs"
            variant="outline"
            onClick={() => setRequest(bookingReminderRequest(op, booking))}
          >
            <LuBellRing aria-hidden />
            {t(`admin:operations.row.${op}`)}
          </Button>
        ))}
        <Button size="xs" variant="outline" onClick={() => setWriting(true)}>
          <LuMessageSquareText aria-hidden />
          {t('admin:operations.row.booking.message_parties')}
        </Button>
      </HStack>
      <OperationBatchDialog
        request={request}
        onClose={() => setRequest(null)}
        onApplied={onDone}
      />
      <SupportMessageDialog
        textKey="admin:operations.message"
        open={writing}
        onClose={() => setWriting(false)}
        sending={message.sending}
        onSend={(text) => message.send(booking.id, text)}
      />
    </>
  )
}
