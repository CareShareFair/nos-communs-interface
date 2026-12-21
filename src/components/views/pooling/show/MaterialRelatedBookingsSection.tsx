import { Box, Flex, HStack, Text } from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarDays, LuChevronRight } from 'react-icons/lu'

import { BookingStatusBadge } from '@/components/molecules/Booking/BookingStatusBadge'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Pagination } from '@/components/ui/pagination'
import { ShowMaterial__MaterialBookingFragment } from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link } from '@/routing'
import {
  ACTIVE_BOOKING_STATUSES,
  bookingStatusPalette,
} from '@/utils/booking/bookingStatus'
import { datePeriodText } from '@/utils/datePeriodText'
import { extractIdFromIri } from '@/utils/extractIdFromIri'

const PAGE_SIZE = 5

interface Props {
  bookings: ShowMaterial__MaterialBookingFragment[]
  currentUserId: string | undefined
  contextIri: string | null
  isCircle: boolean
  isOwner: boolean
}

export const MaterialRelatedBookingsSection = ({
  bookings,
  currentUserId,
  contextIri,
  isCircle,
  isOwner,
}: Props) => {
  const { t, i18n } = useTranslation()
  const [page, setPage] = useState(0)
  const { generateContextualPath } = useContextualPath()
  const bgColor = useColorModeValue('gray.50', 'gray.900')
  const borderColor = useColorModeValue('gray.200', 'gray.700')
  const hoverBg = useColorModeValue('white', 'gray.800')

  const relevantBookings = useMemo(() => {
    const active = bookings.filter((b) =>
      (ACTIVE_BOOKING_STATUSES as readonly string[]).includes(b.status)
    )
    if (isOwner) return active
    if (isCircle && contextIri) {
      return active.filter((b) => b.circle?.id === contextIri)
    }
    return active.filter((b) => b.user?.id === currentUserId)
  }, [bookings, isOwner, isCircle, contextIri, currentUserId])

  if (!relevantBookings.length) return null

  const totalPages = Math.ceil(relevantBookings.length / PAGE_SIZE)
  const safePage = Math.min(page, Math.max(0, totalPages - 1))
  const paginatedBookings = relevantBookings.slice(
    safePage * PAGE_SIZE,
    (safePage + 1) * PAGE_SIZE
  )
  const pageInfo = {
    hasNextPage: safePage < totalPages - 1,
    hasPreviousPage: safePage > 0,
  }

  const getBookingPath = (booking: ShowMaterial__MaterialBookingFragment) =>
    generateContextualPath('bookingShow', {
      id: extractIdFromIri(booking.id),
    })

  const getDateLabel = (booking: ShowMaterial__MaterialBookingFragment) => {
    const effectiveEnd =
      booking.periods && booking.periods.length > 0
        ? booking.periods[booking.periods.length - 1].endDate
        : booking.endDate
    return datePeriodText(booking.startDate, effectiveEnd, t, i18n.language)
  }

  const getApplicantName = (booking: ShowMaterial__MaterialBookingFragment) =>
    booking.circle ? booking.circle.name : (booking.user?.fullname ?? '')

  return (
    <Box
      mt={6}
      rounded="2xl"
      border="1px solid"
      borderColor={borderColor}
      bg={bgColor}
      overflow="hidden"
    >
      <Flex
        px={4}
        py={3}
        align="center"
        gap={3}
        borderBottom="1px solid"
        borderColor={borderColor}
      >
        <LuCalendarDays size={18} />
        <Text fontWeight="semibold" fontSize="sm" flex={1}>
          {t('pooling.show.relatedBookings.title')}
        </Text>
        <Box
          bg="brand.solid"
          color="brand.contrast"
          rounded="full"
          px={2}
          py="1px"
          fontSize="xs"
          fontWeight="bold"
          lineHeight={1.4}
        >
          {relevantBookings.length}
        </Box>
      </Flex>

      <Box py={2}>
        {paginatedBookings.map((booking) => {
          const path = getBookingPath(booking)
          const dotColor = `${bookingStatusPalette(booking.status)}.400`
          const name = getApplicantName(booking)
          const dateLabel = getDateLabel(booking)
          const qty = booking.requestedQuantity ?? 1

          return (
            <Link
              key={booking.id}
              to={path}
              style={{
                display: 'block',
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <HStack
                gap={3}
                px={3}
                py={1.5}
                rounded="md"
                _hover={{ bg: hoverBg }}
                cursor="pointer"
                transition="background 0.15s"
              >
                <Box w="2" h="2" rounded="full" bg={dotColor} flexShrink={0} />

                {booking.circle ? (
                  <CircleLogo
                    circle={booking.circle as any}
                    size="sm"
                    w="8"
                    h="8"
                    flexShrink={0}
                  />
                ) : (
                  <Avatar
                    name={booking.user?.fullname ?? undefined}
                    src={booking.user?.avatar?.contentUrl ?? undefined}
                    size="sm"
                    w="8"
                    h="8"
                    flexShrink={0}
                  />
                )}

                <HStack gap={1.5} flex={1} minW={0} overflow="hidden">
                  <Text
                    fontWeight="semibold"
                    fontSize="sm"
                    overflow="hidden"
                    textOverflow="ellipsis"
                    whiteSpace="nowrap"
                    flexShrink={1}
                  >
                    {name}
                  </Text>
                  <Text fontSize="xs" color="fg.muted" flexShrink={0}>
                    · {dateLabel}
                  </Text>
                </HStack>

                <HStack gap={2} flexShrink={0}>
                  {qty > 1 && (
                    <Text fontSize="sm" color="fg.muted" fontWeight="medium">
                      × {qty}
                    </Text>
                  )}
                  <BookingStatusBadge status={booking.status} size="sm" />
                  <Box color="brand.fg">
                    <LuChevronRight size={16} />
                  </Box>
                </HStack>
              </HStack>
            </Link>
          )
        })}
      </Box>

      {totalPages > 1 && (
        <Box px={4} pb={3}>
          <Pagination
            pageInfo={pageInfo}
            totalCount={relevantBookings.length}
            pageSize={PAGE_SIZE}
            onNextPage={() => setPage((p) => p + 1)}
            onPreviousPage={() => setPage((p) => p - 1)}
            showPageSizeSelector={false}
            compact
          />
        </Box>
      )}
    </Box>
  )
}
