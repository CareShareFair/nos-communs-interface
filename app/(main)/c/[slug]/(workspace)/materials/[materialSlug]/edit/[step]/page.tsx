'use client'

import { clientPage } from '../../../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/edit/MyMaterialEditView').then((m) => ({
    default: m.MyMaterialEditPage,
  }))
)
