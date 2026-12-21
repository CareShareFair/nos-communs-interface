'use client'

import { clientPage } from '../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/circles/my/CommunityDashboardView').then((m) => ({
    default: m.CommunityDashboardPage,
  }))
)
