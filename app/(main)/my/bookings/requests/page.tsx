'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/booking/MyBookingsRequestsView').then(
    (m) => ({ default: m.MyBookingsRequestsView })
  )
)
