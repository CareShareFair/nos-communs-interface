import { Text, VStack } from '@chakra-ui/react'
import { datePeriodText } from '@utils/datePeriodText'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuArrowLeftRight, LuSend } from 'react-icons/lu'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

import type { BookingVariantRow } from './useBookingVariantAdjustment'

type BookingVariantConflictPanelProps = {
  rows: BookingVariantRow[]
  mode: 'view' | 'adjust'
  hasConflict: boolean
  isOwner: boolean
  canAdjust: boolean
  canSend: boolean
  sending: boolean
  borrowerName: string
  onAdjust: () => void
  onSend: () => void
  onCancel: () => void
}

/** Conflicts are 'Y-m-d': read them as local days, not UTC midnights. */
const localDay = (date: string) => `${date}T00:00:00`

const BookingVariantConflictPanelBase = ({
  rows,
  mode,
  hasConflict,
  isOwner,
  canAdjust,
  canSend,
  sending,
  borrowerName,
  onAdjust,
  onSend,
  onCancel,
}: BookingVariantConflictPanelProps) => {
  const { t, i18n } = useTranslation()

  if (mode === 'adjust') {
    return (
      <VStack align="stretch" gap={3}>
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.booking.variants.adjust.note', {
            borrower: borrowerName,
          })}
        </Text>
        <Button
          colorPalette="brand"
          disabled={!canSend}
          loading={sending}
          onClick={onSend}
        >
          <LuSend />
          {t('pooling.booking.variants.adjust.send')}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={sending}>
          {t('pooling.booking.variants.adjust.cancel')}
        </Button>
      </VStack>
    )
  }

  if (!hasConflict) {
    return (
      <Alert status="success" title={t('pooling.booking.variants.ok.title')}>
        {t('pooling.booking.variants.ok.text')}
      </Alert>
    )
  }

  const shortRows = rows.filter((row) => row.shortfall > 0)

  return (
    <VStack align="stretch" gap={3}>
      <Alert
        status="error"
        title={t('pooling.booking.variants.conflict.title')}
      >
        <VStack align="stretch" gap={1}>
          {shortRows.map((row) => (
            <Text key={row.id} fontSize="sm">
              {t('pooling.booking.variants.conflict.line', {
                label: row.labels.join(' · ') || row.label,
                requested: row.quantity,
                count: row.quantity,
                available: row.availableForPeriod,
              })}
            </Text>
          ))}
          {isOwner &&
            shortRows.flatMap((row) =>
              row.conflicts.map((conflict, index) => (
                <Text
                  key={`${row.id}-${conflict.bookingSlug}-${index}`}
                  fontSize="xs"
                  color="fg.muted"
                >
                  {t(
                    conflict.ownerUnavailability
                      ? 'pooling.booking.variants.conflict.ownerUnavailability'
                      : 'pooling.booking.variants.conflict.bookedBy',
                    {
                      name: conflict.borrowerName,
                      count: conflict.quantity,
                      range: datePeriodText(
                        localDay(conflict.startDate),
                        localDay(conflict.endDate),
                        t,
                        i18n.language
                      ),
                    }
                  )}
                </Text>
              ))
            )}
        </VStack>
      </Alert>
      {isOwner && canAdjust && (
        <Button variant="outline" colorPalette="brand" onClick={onAdjust}>
          <LuArrowLeftRight />
          {t('pooling.booking.variants.adjust.propose')}
        </Button>
      )}
    </VStack>
  )
}

export const BookingVariantConflictPanel = memo(BookingVariantConflictPanelBase)
