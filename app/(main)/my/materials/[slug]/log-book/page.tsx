'use client'

import { authedPage } from '../../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/material/maintenance/MaterialMaintenanceLogBookView').then(
    (m) => ({ default: m.MaterialMaintenanceLogBookView })
  )
)
