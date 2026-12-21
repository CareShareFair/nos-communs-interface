'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/booking/MyBookingShowView').then(
    (m) => ({ default: m.MyBookingShowView })
  )
)
