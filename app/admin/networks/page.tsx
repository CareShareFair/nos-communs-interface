'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/admin/networks/AdminNetworksListPage').then((m) => ({
    default: m.AdminNetworksListPage,
  }))
)
