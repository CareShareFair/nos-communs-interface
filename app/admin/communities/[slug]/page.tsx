'use client'

import { clientPage } from '../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/communities/AdminCommunitiesDetailView').then(
    (m) => ({ default: m.AdminCommunitiesDetailView })
  )
)
