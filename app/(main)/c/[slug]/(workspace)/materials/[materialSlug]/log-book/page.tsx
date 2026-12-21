'use client'

import { clientPage } from '../../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/material/maintenance/MaterialMaintenanceLogBookView').then(
    (m) => ({ default: m.MaterialMaintenanceLogBookView })
  )
)
