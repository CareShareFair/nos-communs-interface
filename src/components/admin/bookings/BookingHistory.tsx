import { List, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { useBookingHistory } from '../operations/useBookingHistory'
import { formatParisDateTime } from './adminBookingListRow'
import { historyItemText } from './bookingHistoryText'

const T = 'admin:operations.history'

/**
 * « Historique » of a booking: its creation, the changes of its fields and the admin actions on
 * it, oldest first. Every text is plain text.
 */
export function BookingHistory({
  bookingId,
  version,
}: {
  bookingId: string
  version: number
}) {
  const { t, i18n } = useTranslation()
  const { items, loading, failed } = useBookingHistory(bookingId, version)

  return (
    <Stack as="section" gap="2" aria-labelledby="booking-history-title">
      <Text id="booking-history-title" fontWeight="semibold">
        {t(`${T}.title`)}
      </Text>
      {failed ? (
        <Text fontSize="sm" color="fg.error">
          {t(`${T}.error`)}
        </Text>
      ) : items.length === 0 ? (
        <Text fontSize="sm" color="fg.muted">
          {loading ? t('global:loading') : t(`${T}.empty`)}
        </Text>
      ) : (
        <List.Root gap="2" fontSize="sm" listStyleType="none">
          {items.map((item) => {
            const { title, detail } = historyItemText(item, t, i18n)
            // An admin action's sentence names its actor and origin already.
            const actor = item.kind === 'admin' ? null : item.actor
            return (
              <List.Item key={`${item.kind}:${item.id}`}>
                <Text color="fg.muted">
                  {formatParisDateTime(item.occurredAt)}
                </Text>
                <Text>
                  {title}
                  {detail && (
                    <Text as="span" color="fg.muted">
                      {' : '}
                      {detail}
                    </Text>
                  )}
                  {actor && (
                    <Text as="span" color="fg.muted">
                      {' — '}
                      {actor.name}
                    </Text>
                  )}
                </Text>
              </List.Item>
            )
          })}
        </List.Root>
      )}
    </Stack>
  )
}
