import type { MyBookingsListQuery } from '@/graphql/api/generated'

/** A row of "Mes réservations": what it shows and what its status actions need. */
export type MyBookingRow = NonNullable<
  NonNullable<
    NonNullable<
      NonNullable<MyBookingsListQuery['materialBookings']>['edges']
    >[number]
  >['node']
>
