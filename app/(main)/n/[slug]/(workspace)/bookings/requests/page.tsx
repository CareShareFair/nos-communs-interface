'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/booking/MyBookingsRequestsView').then(
    (m) => ({ default: m.MyBookingsRequestsPage })
  )
)
