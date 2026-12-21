'use client'

import { authedPage } from '../../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/material/calendar/MyBookingCalendarView').then(
    (m) => ({ default: m.MyBookingCalendarView })
  )
)
