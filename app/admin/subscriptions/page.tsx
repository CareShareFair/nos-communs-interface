'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/subscriptions/AdminNetworkSubscriptionsView').then(
    (m) => ({ default: m.AdminNetworkSubscriptionsView })
  )
)
