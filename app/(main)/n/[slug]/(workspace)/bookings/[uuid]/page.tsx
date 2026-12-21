'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/booking/MyBookingShowView').then(
    (m) => ({ default: m.MyBookingShowPage })
  )
)
