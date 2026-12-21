'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/admin/materials/AdminMaterialsListPage').then((m) => ({
    default: m.AdminMaterialsListPage,
  }))
)
