'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/admin/users/AdminUsersListPage').then((m) => ({
    default: m.AdminUsersListPage,
  }))
)
