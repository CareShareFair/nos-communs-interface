import { isFinishedBookingStatus } from './bookingStatus'

export function isArchivedBookingStatus(status: string): boolean {
  return isFinishedBookingStatus(status)
}
