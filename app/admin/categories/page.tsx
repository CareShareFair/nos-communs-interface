'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/categories/AdminCategoriesView').then(
    (m) => ({ default: m.AdminCategoriesView })
  )
)
