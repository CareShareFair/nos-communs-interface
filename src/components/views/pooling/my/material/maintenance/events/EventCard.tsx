import React from 'react'

import { BookingEventCard } from './booking/BookingEventCard'
import {
  EventNode,
  isBookingEvent,
  isMessageEvent,
  isStatusEvent,
} from './eventGuards'
import { MessageEventCard } from './message/MessageEventCard'
import { StatusEventCard } from './status/StatusEventCard'

interface EventCardProps {
  event: EventNode
}

export const EventCard: React.FC<EventCardProps> = ({ event }) => {
  if (isMessageEvent(event)) {
    return <MessageEventCard eventId={event.id} />
  }

  if (isBookingEvent(event)) {
    return <BookingEventCard eventId={event.id} />
  }

  if (isStatusEvent(event)) {
    return <StatusEventCard eventId={event.id} />
  }

  return null
}
