import { Grid } from '@chakra-ui/react'
import { datePeriodText } from '@utils/datePeriodText'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuLayers } from 'react-icons/lu'

import { BookingTabCard } from '../BookingTabCard'
import { BookingVariantConflictPanel } from './BookingVariantConflictPanel'
import { BookingVariantLinesTable } from './BookingVariantLinesTable'
import { useBookingVariantAdjustment } from './useBookingVariantAdjustment'

type BookingVariantLinesCardProps = {
  booking: Parameters<typeof useBookingVariantAdjustment>[0]['booking']
  isOwner: boolean
  startDate: string
  endDate: string
  borrowerName: string
}

/** Requested combinations against what is free over the period (COM-247). */
const BookingVariantLinesCardBase = ({
  booking,
  isOwner,
  startDate,
  endDate,
  borrowerName,
}: BookingVariantLinesCardProps) => {
  const { t, i18n } = useTranslation()
  const adjustment = useBookingVariantAdjustment({ booking, isOwner })

  return (
    <BookingTabCard
      icon={<LuLayers />}
      iconBg="purple.subtle"
      iconColor="brand.fg"
      title={t('pooling.booking.variants.title')}
      subtitle={t('pooling.booking.variants.subtitle', {
        axes: adjustment.axisNames.join(' × '),
        range: datePeriodText(startDate, endDate, t, i18n.language),
      })}
    >
      <Grid
        templateColumns={{ base: '1fr', lg: '1fr 320px' }}
        gap={4}
        alignItems="start"
      >
        <BookingVariantLinesTable
          rows={adjustment.rows}
          mode={adjustment.mode}
          total={
            adjustment.mode === 'adjust'
              ? adjustment.proposedTotal
              : adjustment.requestedTotal
          }
          onProposedChange={adjustment.setProposed}
        />
        <BookingVariantConflictPanel
          rows={adjustment.rows}
          mode={adjustment.mode}
          hasConflict={adjustment.hasConflict}
          isOwner={isOwner}
          canAdjust={adjustment.canAdjust}
          canSend={adjustment.canSend}
          sending={adjustment.sending}
          borrowerName={borrowerName}
          onAdjust={adjustment.startAdjust}
          onSend={() => void adjustment.send()}
          onCancel={adjustment.cancelAdjust}
        />
      </Grid>
    </BookingTabCard>
  )
}

export const BookingVariantLinesCard = memo(BookingVariantLinesCardBase)
