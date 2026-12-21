'use client'

import { authedPage } from '../../../../_lib/clientPage'
import { grantAdminMaterialEdit } from '@/routes/_hooks/requireAuthGrants'

export default authedPage(
  () =>
    import('@/components/views/admin/materials/AdminMaterialEditView').then(
      (m) => ({ default: m.AdminMaterialEditView })
    ),
  { grant: grantAdminMaterialEdit }
)
