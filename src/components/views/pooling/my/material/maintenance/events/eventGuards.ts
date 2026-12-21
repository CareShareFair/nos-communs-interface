type MaterialEvent = {
  __typename?: 'MaterialEvent'
  id: string
  type: string
  createdAt?: string
}

export type EventNode = MaterialEvent

type EventType = 'message' | 'booking' | 'status'

type MessageEvent = MaterialEvent & {
  type: 'message'
  message: string
  author: {
    id: string
    firstname: string
    lastname: string
    avatar?: {
      contentUrl: string
    }
  }
}

type BookingEvent = MaterialEvent & {
  type: 'booking'
  booking: {
    id: string
  }
}

type StatusEvent = MaterialEvent & {
  type: 'status'
  status: 'available' | 'unavailable' | 'maintenance'
  reason?: string
}

type EventMap = {
  message: MessageEvent
  booking: BookingEvent
  status: StatusEvent
}

export function isEventType<T extends EventType>(
  event: EventNode,
  type: T
): event is EventMap[T] {
  return event.type === type
}

// Per-event-type guards
export const isMessageEvent = (event: EventNode): event is MessageEvent =>
  isEventType(event, 'message')
export const isBookingEvent = (event: EventNode): event is BookingEvent =>
  isEventType(event, 'booking')
export const isStatusEvent = (event: EventNode): event is StatusEvent =>
  isEventType(event, 'status')
