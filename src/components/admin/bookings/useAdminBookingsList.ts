import type { ListSpec } from '@/components/admin/list/core/listSpec'
import { useListRowsQuery } from '@/components/admin/list/useListRowsQuery'
import {
  type AdminBookingsList_BookingFragment,
  AdminBookingsListDocument,
  type AdminBookingsListQuery,
} from '@/graphql/api/generated'

import type { AdminBookingListRow } from './adminBookingListRow'

const connectionOf = (data: AdminBookingsListQuery | undefined) =>
  data?.adminMaterialBookings
const toRow = (node: AdminBookingsList_BookingFragment): AdminBookingListRow =>
  node

/** The bookings of a spec's page (`adminMaterialBookings(spec:)`), every space included. */
export function useAdminBookingsList(
  spec: ListSpec,
  page: number,
  pageSize: number
) {
  return useListRowsQuery(
    AdminBookingsListDocument,
    connectionOf,
    toRow,
    spec,
    page,
    pageSize
  )
}

export type AdminBookingsListing = ReturnType<typeof useAdminBookingsList>
