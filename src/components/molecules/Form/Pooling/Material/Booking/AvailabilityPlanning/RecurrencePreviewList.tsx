import { Badge, Spinner, Text, VStack, Wrap } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import type { RecurrenceConfig } from '@/utils/recurrence'

import { type RecurrenceSlot, useRecurrenceSlots } from './useRecurrenceSlots'

export type { RecurrenceSlot }

interface Props {
  materialId: string
  startDate: string | null
  endDate: string | null
  quantity: number
  config: RecurrenceConfig
  /** Pre-fetched slots — when provided, skips the internal API call. */
  externalSlots?: RecurrenceSlot[]
}

export const RecurrencePreviewList = ({
  materialId,
  startDate,
  endDate,
  quantity,
  config,
  externalSlots,
}: Props) => {
  const { i18n, t } = useTranslation()
  const { slots: fetchedSlots } = useRecurrenceSlots(
    externalSlots
      ? { materialId, startDate: null, endDate: null, quantity, config }
      : { materialId, startDate, endDate, quantity, config }
  )
  const slots = externalSlots ?? fetchedSlots

  if (!startDate || !endDate) return null

  const formatDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString(i18n.language, {
      day: 'numeric',
      month: 'short',
    })
  }

  return (
    <VStack align="stretch" gap={2}>
      <Text fontSize="sm" fontWeight="medium" color="fg.muted">
        {t('pooling.booking.recurrence.preview.title')}
      </Text>

      {slots.length === 0 ? (
        <Spinner size="sm" />
      ) : (
        <Wrap gap={2}>
          {slots.map((slot, i) => (
            <Badge
              key={i}
              colorPalette={slot.available ? 'green' : 'red'}
              variant="subtle"
              px={2}
              py={1}
              borderRadius="md"
              fontSize="xs"
            >
              {formatDate(slot.startDate)}
              {slot.startDate !== slot.endDate &&
                ` → ${formatDate(slot.endDate)}`}
              {!slot.available &&
                ` (${t('pooling.booking.recurrence.preview.unavailable')})`}
            </Badge>
          ))}
        </Wrap>
      )}
    </VStack>
  )
}
