'use client'

import { authedPage } from '../../../../_lib/clientPage'
import { grantAdminUserEdit } from '@/routes/_hooks/requireAuthGrants'

export default authedPage(
  () =>
    import('@/components/views/admin/users/AdminUserEditView').then((m) => ({
      default: m.AdminUserEditView,
    })),
  { grant: grantAdminUserEdit }
)
