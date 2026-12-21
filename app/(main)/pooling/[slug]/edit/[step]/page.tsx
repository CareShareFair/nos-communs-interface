'use client'

import { authedPage } from '../../../../../_lib/clientPage'
import { grantPoolingMaterialEdit } from '@/routes/_hooks/requireAuthGrants'

export default authedPage(
  () =>
    import('@/components/views/pooling/edit/MyMaterialEditView').then((m) => ({
      default: m.MyMaterialEditView,
    })),
  { grant: grantPoolingMaterialEdit }
)
