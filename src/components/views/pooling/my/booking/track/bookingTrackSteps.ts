import {
  bookingFocus,
  type FocusableOccurrence,
} from '../list/bookingFocus'

/** Where a step of a booking's track stands. */
export type TrackStepState = 'done' | 'current' | 'upcoming' | 'late' | 'off'

export type TrackStep = {
  /** Under pooling.booking.track.step. */
  key: string
  state: TrackStepState
  /** The day it happened or is planned, as an ISO date. */
  date?: string | null
}

type TrackBooking = {
  status: string
  startDate: string
  endDate: string
  createdAt?: string | null
  pickedUpAt?: string | null
  currentOccurrence?: FocusableOccurrence | null
}

/** Local midnight today, as an instant: a day booking ends at 00:00 of its last day. */
const todayStart = (now: Date) => {
  const day = new Date(now)
  day.setHours(0, 0, 0, 0)
  return day.getTime()
}

/**
 * The track of a booking ("Suivi"): the request, the lender's answer, the handover and the
 * return, each done, under way, to come, late, or off once the request was turned down or
 * withdrawn. An archived booking keeps its request and says it was archived: what happened in
 * between is not recorded.
 */
export function bookingTrackSteps(
  booking: TrackBooking,
  side: 'owner' | 'applicant',
  now: Date = new Date()
): TrackStep[] {
  const { status } = booking
  const focus = bookingFocus(booking)
  const pickedUpAt = focus.pickedUpAt
  const request: TrackStep = {
    key: side === 'owner' ? 'requestReceived' : 'requestSent',
    state: 'done',
    date: booking.createdAt,
  }

  if (status === 'closed') {
    return [request, { key: 'archived', state: 'done' }]
  }

  const stopped = status === 'rejected' || status === 'canceled'
  const accepted = status === 'confirmed' || status === 'returned'
  const decision: TrackStep = stopped
    ? { key: status, state: 'done' }
    : accepted || pickedUpAt
      ? { key: 'accepted', state: 'done' }
      : {
          key: status === 'counter_proposal' ? 'counterProposal' : 'awaiting',
          state: 'current',
        }

  const returned = status === 'returned'
  const pickup: TrackStep = stopped
    ? { key: 'pickup', state: 'off' }
    : pickedUpAt || returned
      ? {
          key: 'pickedUp',
          state: 'done',
          date: pickedUpAt ?? focus.startDate,
        }
      : {
          key: 'pickup',
          state: status === 'confirmed' ? 'current' : 'upcoming',
          date: focus.startDate,
        }

  const late =
    !returned &&
    (status === 'confirmed' || Boolean(pickedUpAt)) &&
    new Date(focus.endDate).getTime() < todayStart(now)
  const giveBack: TrackStep = stopped
    ? { key: 'return', state: 'off' }
    : returned
      ? { key: 'returned', state: 'done', date: focus.endDate }
      : {
          key: 'return',
          state: late ? 'late' : pickedUpAt ? 'current' : 'upcoming',
          date: focus.endDate,
        }

  return [request, decision, pickup, giveBack]
}
