'use client'

import { clientPage } from '../../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/material/calendar/MyBookingCalendarView').then(
    (m) => ({ default: m.MyBookingCalendarView })
  )
)
