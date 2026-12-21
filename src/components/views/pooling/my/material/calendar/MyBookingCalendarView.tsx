import { useLazyQuery, useQuery } from '@apollo/client/react'
import { Container } from '@chakra-ui/react'
import { datePeriodText } from '@utils/datePeriodText'
import { moneyFormat } from '@utils/money'
import { addDays, format, subSeconds } from 'date-fns'
import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FiHome } from 'react-icons/fi'

import { useAuth } from '@/auth/useAuth'
import { H1 } from '@/components/atoms/Heading'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import {
  BookingCalendar,
  CalendarEventInfo,
} from '@/components/molecules/Calendar/BookingCalendar'
import { InstanceMonthTimeline } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/InstanceMonthTimeline/InstanceMonthTimeline'
import type { TimelineBookingInput } from '@/components/molecules/Form/Pooling/Material/Booking/AvailabilityPlanning/instanceTimelineProjection'
import {
  BreadcrumbCurrentLink,
  BreadcrumbLink,
  BreadcrumbRoot,
} from '@/components/ui/breadcrumb'
import { MATERIAL_BOOKING_STATUSES_FOR_AVAILABILITY } from '@/domain/booking/types'
import {
  BookingTable__MaterialBookingFragment,
  MaterialBookingCalendarDocument,
  MaterialCalendar__MaterialBookingFragment,
  MaterialCalendar_DatePeriodFragment,
  MaterialCalendarDocument,
} from '@/graphql/api/generated'
import { useCalendarOperations } from '@/hooks/Material/Booking/useCalendarOperations'
import { useContextualPath } from '@/hooks/useContextualPath'
import { PoolingRoutes, StaticPagesRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useParams } from '@/routing'

import { BookingSummaryModal } from './BookingSummaryModal'
import { UnavailableModal } from './UnavailableModal'

export const MyBookingCalendarView = () => {
  const { t, i18n } = useTranslation()
  const params = useParams<{ slug?: string; materialSlug?: string }>()
  const materialSlug = params.materialSlug ?? params.slug
  const { generateContextualPath } = useContextualPath()
  const auth = useAuth()

  const {
    error,
    data,
    refetch: refetchMaterialCalendar,
  } = useQuery(MaterialCalendarDocument, {
    variables: {
      id: `/materials/${materialSlug}`,
      statuses: MATERIAL_BOOKING_STATUSES_FOR_AVAILABILITY,
    },
    skip: !materialSlug,
  })
  const [isOpenBookingManagerModal, setBookingManagerModalState] =
    useState(false)
  const [isOpenUnavailableModal, setUnavailableModalState] = useState(false)
  const [selectedBooking, setSelectedBooking] = useState<
    MaterialCalendar__MaterialBookingFragment | undefined
  >(undefined)

  const material = data?.material

  const instanceTotalCount = material?.instances?.totalCount ?? 0

  const showFleetTimeline = Boolean(
    material?.instanceManagementEnabled &&
    (!material?.stockOnlyMode || instanceTotalCount > 1)
  )

  const timelineBookings = useMemo((): TimelineBookingInput[] => {
    if (!material?.bookings?.edges) return []
    return material.bookings.edges
      .map((e) => e?.node)
      .filter((n): n is NonNullable<typeof n> => Boolean(n?.id))
      .map((n) => ({
        id: n.id,
        status: n.status,
        comment: n.comment,
        ownerUnavailability: n.ownerUnavailability,
        user: n.user ? { id: n.user.id } : undefined,
        instances: n.instances,
        periods:
          n.periods?.map((p) => ({
            id: p.id,
            startDate: p.startDate,
            endDate: p.endDate,
          })) ?? [],
      }))
  }, [material?.bookings?.edges])

  const bookingCardBookings = useMemo(():
    | BookingTable__MaterialBookingFragment[]
    | undefined => {
    if (!material?.bookings?.edges) return undefined
    const nodes = material.bookings.edges
      .map((e) => e?.node)
      .filter((n): n is NonNullable<typeof n> => Boolean(n?.id))
    if (nodes.length === 0) return undefined
    return nodes as BookingTable__MaterialBookingFragment[]
  }, [material?.bookings?.edges])

  const generateEvent = (
    materialBookingPeriod: MaterialCalendar_DatePeriodFragment
  ) => {
    const { price, booking, startDate, endDate } = materialBookingPeriod
    const { user } = booking

    const isUnavailableEvent = user?.id === auth.user?.id
    let event = {
      groupId: booking.id,
      comment: booking.comment ? `(${booking.comment})` : '',
      start: new Date(startDate),
      end: addDays(new Date(endDate), 1),
      allDay: true,
      userName: user?.fullname,
      userId: user?.id,
      datePeriod: datePeriodText(startDate, endDate, t, i18n.language),
      price: price && moneyFormat(price / 100, i18n.language),
      backgroundColor: '#ffde59',
      borderColor: '#ffde59',
      textColor: '#000',
      modal: () => setBookingManagerModalState(true),
      editable: false,
    }

    if (isUnavailableEvent) {
      event = {
        ...event,
        modal: () => setUnavailableModalState(true),
        backgroundColor: '#ffde59',
        borderColor: 'gray',
        textColor: 'black',
        editable: true,
      }
    }
    return event
  }
  const events =
    material?.bookings?.edges?.flatMap(
      (edge) =>
        edge?.node?.periods?.map((period) => generateEvent(period)) ?? []
    ) ?? []

  const [queryBookingLazyQuery] = useLazyQuery(MaterialBookingCalendarDocument)

  const { changeDate, deleteUnavailable, unavailable } = useCalendarOperations()

  const handleEventMove = async (eventInfo: CalendarEventInfo) => {
    const { start, end } = eventInfo.event
    if (!start || !end) return
    return changeDate({
      variables: {
        id: eventInfo.event.groupId,
        startDate: format(start, 'yyyy-MM-dd'),
        endDate: format(subSeconds(end, 1), 'yyyy-MM-dd'),
      },
    })
  }

  const eventTitle = ({
    userId,
    userName,
    datePeriod,
    price,
    comment = '',
  }: Record<string, unknown>) => {
    if (userId === auth.user?.id) {
      return `${t(
        'pooling.booking.calendar.unavailable.eventTitle'
      )} ${comment}`
    }
    return `${userName} · ${datePeriod} · ${price}`
  }

  return (
    (error && <p>{error.message}</p>) ||
    (material && (
      <Container maxW="7xl">
        <BreadcrumbRoot py={2} color="brand.600">
          <BreadcrumbLink asChild>
            <Link to={StaticPagesRoutes.Home}>
              <FiHome />
            </Link>
          </BreadcrumbLink>
          <BreadcrumbLink asChild>
            <Link to={generateContextualPath('materials')}>
              {t('menu.my.materials')}
            </Link>
          </BreadcrumbLink>
          <BreadcrumbLink asChild>
            <Link
              to={generateContextualPath('materialShow', {
                materialSlug: materialSlug!,
              })}
            >
              {material.name}
            </Link>
          </BreadcrumbLink>
          <BreadcrumbCurrentLink>
            {t('menu.my.material.bookingCalendar', {
              material,
            })}
          </BreadcrumbCurrentLink>
        </BreadcrumbRoot>
        <H1>
          {t('pooling.my_materials.calendar.heading', {
            name: material.name,
          })}
        </H1>
        {showFleetTimeline ? (
          <InstanceMonthTimeline
            materialId={material.id}
            bookings={timelineBookings}
            bookingCardBookings={bookingCardBookings}
            currentUserId={auth.user?.id}
            stockOnlyMode={material.stockOnlyMode}
            calendarMaterial={{
              userPricingPeriods: material.userPricingPeriods,
            }}
            onUnavailableCreated={() => {
              void refetchMaterialCalendar()
            }}
          />
        ) : (
          <BookingCalendar
            events={events}
            handleEventMove={handleEventMove}
            eventTitle={eventTitle}
            queryBookingLazyQuery={queryBookingLazyQuery}
            unavailable={unavailable}
            materialId={material?.id}
            setSelectedBooking={setSelectedBooking}
          />
        )}
        {selectedBooking && (
          <>
            <BookingSummaryModal
              isOpen={isOpenBookingManagerModal}
              close={() => setBookingManagerModalState(false)}
              booking={selectedBooking}
            />

            <UnavailableModal
              isOpen={isOpenUnavailableModal}
              close={() => setUnavailableModalState(false)}
              booking={selectedBooking}
              onDelete={deleteUnavailable}
            />
          </>
        )}
      </Container>
    )) || <FullScreenLoader />
  )
}
