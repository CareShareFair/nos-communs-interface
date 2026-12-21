'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/plans').then((m) => ({
    default: m.AdminPlansView,
  }))
)
