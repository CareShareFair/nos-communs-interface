import './calendar.scss'

import type { LazyQueryExecFunction } from '@apollo/client/react'
import type { useMutation } from '@apollo/client/react'
import { Box } from '@chakra-ui/react'
import { EventInput } from '@fullcalendar/core'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin from '@fullcalendar/interaction'
import listPlugin from '@fullcalendar/list'
import FullCalendar from '@fullcalendar/react'
import React, { Dispatch, SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'

import type {
  Exact,
  MaterialBookingCalendarQuery,
  MaterialCalendar__MaterialBookingFragment,
  UnavailableMaterialBookingMutation,
  UnavailableMaterialBookingMutationVariables,
} from '@/graphql/api/generated'

export type CalendarEventInfo = {
  event: {
    groupId: string
    start: Date | null
    end: Date | null
  }
  revert: () => void
}

type CalendarProps = {
  events: EventInput[]
  handleEventMove: (eventInfo: CalendarEventInfo) => void
  eventTitle: ({
    userId,
    userName,
    datePeriod,
    price,
    comment,
  }: Record<string, unknown>) => string
  queryBookingLazyQuery: LazyQueryExecFunction<
    MaterialBookingCalendarQuery,
    Exact<{ id: string }>
  >
  unavailable: useMutation.MutationFunction<
    UnavailableMaterialBookingMutation,
    UnavailableMaterialBookingMutationVariables
  >
  materialId: string
  setSelectedBooking: Dispatch<
    SetStateAction<MaterialCalendar__MaterialBookingFragment | undefined>
  >
}

export const BookingCalendar: React.FC<CalendarProps> = ({
  events,
  handleEventMove,
  eventTitle,
  queryBookingLazyQuery,
  unavailable,
  materialId,
  setSelectedBooking,
}) => {
  const { t, i18n } = useTranslation()
  return (
    <Box my={5}>
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin, listPlugin]}
        initialView="dayGridMonth"
        eventClick={async ({ event }) => {
          const { data: dataBooking } = await queryBookingLazyQuery({
            variables: {
              id: event.groupId,
            },
          })

          if (dataBooking?.materialBooking) {
            setSelectedBooking(dataBooking.materialBooking)
            event.extendedProps.modal()
          }
        }}
        dateClick={async ({ dateStr }) => {
          await unavailable({
            variables: {
              materialId,
              startDate: dateStr,
              endDate: dateStr,
            },
          })
        }}
        locale={i18n.language}
        firstDay={Number.parseInt(t('global:calendar.firstDay'), 10)}
        headerToolbar={{
          right: 'prev,next dayGridMonth,listMonth',
          left: 'title',
        }}
        editable
        eventResize={(eventInfo) => {
          handleEventMove(eventInfo)
        }}
        eventDrop={(eventInfo) => {
          handleEventMove(eventInfo)
        }}
        events={events}
        eventContent={(eventInfo) => {
          return (
            <div style={{ padding: 8 }}>
              {eventTitle(eventInfo.event.extendedProps)}
            </div>
          )
        }}
        titleFormat={{
          year: 'numeric',
          month: 'long',
        }}
        buttonText={{
          today: t('global:calendar.today'),
          month: t('global:calendar.month'),
          list: t('global:calendar.list'),
        }}
        views={{
          dayGridMonth: {
            titleFormat: {
              year: 'numeric',
              month: 'long',
            },
            eventTimeFormat: {
              hour: '2-digit',
              minute: '2-digit',
            },
          },
        }}
      />
    </Box>
  )
}
