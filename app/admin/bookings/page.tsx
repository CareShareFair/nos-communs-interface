'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/admin/bookings/AdminBookingsListPage').then((m) => ({
    default: m.AdminBookingsListPage,
  }))
)
