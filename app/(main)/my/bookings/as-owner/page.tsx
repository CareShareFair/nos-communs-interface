'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/booking/MyBookingsAsOwnerView').then(
    (m) => ({ default: m.MyBookingsAsOwnerView })
  )
)
