import {
  Box,
  Button,
  Card,
  Flex,
  HStack,
  Icon,
  Spinner,
  Stack,
  Tag,
  Text,
} from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPackageCheck } from 'react-icons/lu'

import { BookingStatusActionButton } from '@/components/atoms/Button/material/booking/BookingStatusActionButton'
import { InsuranceCertificateBadge } from '@/components/atoms/InsuranceCertificateBadge/InsuranceCertificateBadge'
import { BookingPriceStatContent } from '@/components/atoms/Stat/Material/Booking/BookingPriceStat'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Avatar } from '@/components/ui/avatar'
import { MaterialMaintenanceLogBook_EventBooking__MaterialBookingFragment } from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link as RouterLink } from '@/routing'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

interface BookingEventCardContentProps {
  booking: MaterialMaintenanceLogBook_EventBooking__MaterialBookingFragment
}

export const BookingEventCardContent: React.FC<
  BookingEventCardContentProps
> = ({ booking }) => {
  const { t, i18n } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  // When the material left, for the log book's trace of who had it and since when.
  const pickedUpDate = booking.pickedUpAt
    ? new Date(booking.pickedUpAt).toLocaleString(i18n.language, {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null
  const bookingPriceStat = useMemo(() => {
    return (
      (booking && booking.periods && (
        <BookingPriceStatContent
          price={booking.price || 0}
          periods={booking.periods.map(({ id, startDate, endDate }) => {
            return {
              id,
              startDate,
              endDate,
            }
          })}
        />
      )) || <Spinner />
    )
  }, [booking])

  return (
    <Box color="gray.300">
      <Flex>
        <Card.Root roundedRight="none">
          <Card.Body p={0}>
            <Box asChild roundedLeft="2xl" objectFit="cover" maxH="300px">
              {/* Decorative: the material is already identified by the parent
                  maintenance log book page; this fragment omits its name. */}
              <img
                src={booking.material?.images?.edges?.[0]?.node?.contentUrl}
                alt=""
              />
            </Box>
          </Card.Body>
        </Card.Root>
        <Card.Root roundedLeft="none" borderLeft="0">
          <Card.Body>
            <Stack gap={3}>
              <Tag.Root colorPalette="brand">
                <Tag.Label>
                  {t('pooling.booking.status', {
                    context: booking.status,
                  })}
                </Tag.Label>
              </Tag.Root>
              {pickedUpDate ? (
                <HStack gap={2} textStyle="sm" color="fg.muted">
                  <Icon as={LuPackageCheck} color="green.500" aria-hidden />
                  <Text>
                    {booking.pickedUpBy?.fullname
                      ? t('pooling.booking.pickUp.doneBy', {
                          date: pickedUpDate,
                          name: booking.pickedUpBy.fullname,
                        })
                      : t('pooling.booking.pickUp.done', {
                          date: pickedUpDate,
                        })}
                  </Text>
                </HStack>
              ) : null}
              {booking.circle ? (
                <HStack gap="3">
                  <CircleLogo circle={booking.circle} />
                  <Box textStyle="sm">
                    <HStack gap={1} alignItems="center">
                      <Text fontWeight="medium">{booking.circle.name}</Text>
                      <InsuranceCertificateBadge
                        insuranceCertificate={
                          (booking.circle as any).insuranceCertificateDocument
                        }
                        size="1em"
                      />
                    </HStack>
                    {booking.user && (
                      <Text fontSize="xs" color="fg.muted">
                        {t('pooling.booking.via')} {booking.user.fullname}
                      </Text>
                    )}
                  </Box>
                </HStack>
              ) : booking.user ? (
                <HStack gap="3">
                  <Avatar src={booking.user.avatar?.contentUrl} />
                  <Box textStyle="sm">
                    <Text fontWeight="medium">{booking.user.fullname}</Text>
                  </Box>
                </HStack>
              ) : null}
              {bookingPriceStat}
              <BookingStatusActionButton id={booking.id} />
              <Button asChild>
                <RouterLink
                  to={generateContextualPath('bookingShow', {
                    id: extractIdFromIri(booking.id),
                  })}
                >
                  {t('global:see')}
                </RouterLink>
              </Button>
            </Stack>
          </Card.Body>
        </Card.Root>
      </Flex>
    </Box>
  )
}
