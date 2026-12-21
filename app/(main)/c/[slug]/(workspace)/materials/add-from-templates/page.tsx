'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/material/addFromTemplates/AddMaterialsFromTemplatesView').then(
    (m) => ({ default: m.AddMaterialsFromTemplatesPage })
  )
)
