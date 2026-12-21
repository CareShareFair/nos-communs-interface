'use client'

import { clientPage } from '../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/subscriptions/AdminNetworkSubscriptionDetailView').then(
    (m) => ({ default: m.AdminNetworkSubscriptionDetailView })
  )
)
