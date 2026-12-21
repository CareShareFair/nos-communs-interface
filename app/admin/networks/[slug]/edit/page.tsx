'use client'

import { clientPage } from '../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/networks/AdminNetworkEditView').then(
    (m) => ({ default: m.AdminNetworkEditView })
  )
)
