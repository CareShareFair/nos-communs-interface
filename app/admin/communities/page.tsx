'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/admin/communities/AdminCommunitiesListPage').then(
    (m) => ({ default: m.AdminCommunitiesListPage })
  )
)
