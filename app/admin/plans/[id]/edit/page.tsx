'use client'

import { authedPage } from '../../../../_lib/clientPage'
import { grantAdminPlanEdit } from '@/routes/_hooks/requireAuthGrants'

export default authedPage(
  () =>
    import('@/components/views/admin/plans').then((m) => ({
      default: m.AdminPlanEditView,
    })),
  { grant: grantAdminPlanEdit }
)
