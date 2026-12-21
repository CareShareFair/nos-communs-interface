import { Box, Flex } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { BookingPriceStat } from '@/components/atoms/Stat/Material/Booking/BookingPriceStat'
import { MaterialHorizontalCard } from '@/components/molecules/Cards/MaterialHorizontalCard'
import { UserCard } from '@/components/molecules/Cards/UserCard/UserCard'
import { Button } from '@/components/ui/button'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link } from '@/routing'
import { dateFnsLocaleByAppLocale, formatOptionalDate } from '@/utils/date'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

import { Props } from './types'

export const BookingSummaryModal = ({ isOpen, close, booking }: Props) => {
  const { t, i18n } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const locale = dateFnsLocaleByAppLocale(i18n.language)

  const displayName = booking.circle
    ? `${booking.circle.name} (${t('pooling.booking.via')} ${booking.user?.fullname || ''})`
    : booking.user?.fullname || ''

  return (
    <DialogRoot
      lazyMount
      open={isOpen}
      onOpenChange={({ open }) => {
        if (!open) close()
      }}
      placement="center"
    >
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>
          {t('pooling.booking.calendar.modal.title', {
            booking,
            dateOfCreation: formatOptionalDate(booking.createdAt, 'P', {
              locale,
            }),
            user: displayName,
          })}
        </DialogHeader>
        <DialogCloseTrigger />
        <DialogBody>
          <Flex gap={5}>
            <Box>
              {booking.material && (
                <MaterialHorizontalCard material={booking.material} />
              )}
            </Box>
            {booking.user && (
              <Box>
                <UserCard user={booking.user} />
              </Box>
            )}
            <Box>
              <Flex direction="column" gap={10}>
                <BookingPriceStat
                  price={booking.price || 0}
                  periods={
                    booking.periods?.map((period) => {
                      const { id, startDate, endDate } = period
                      return {
                        id,
                        startDate,
                        endDate,
                      }
                    }) ?? []
                  }
                />
              </Flex>
            </Box>
          </Flex>
        </DialogBody>
        <DialogFooter>
          <Link
            to={generateContextualPath('bookingShow', {
              id: extractIdFromIri(booking.id),
            })}
          >
            <Button variant="ghost" colorPalette="brand">
              {t('pooling.booking.calendar.modal.manage')}
            </Button>
          </Link>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  )
}
