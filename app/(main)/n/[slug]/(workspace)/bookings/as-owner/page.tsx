'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/booking/MyBookingsAsOwnerView').then(
    (m) => ({ default: m.MyBookingsAsOwnerPage })
  )
)
