'use client'

import { clientPage } from '../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/networks/my/NetworkDashboardView').then((m) => ({
    default: m.NetworkDashboardPage,
  }))
)
