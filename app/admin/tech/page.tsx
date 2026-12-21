'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/tech/AdminTechView').then((m) => ({
    default: m.AdminTechView,
  }))
)
