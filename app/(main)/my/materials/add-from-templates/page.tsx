'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/material/addFromTemplates/AddMaterialsFromTemplatesView').then(
    (m) => ({ default: m.AddMaterialsFromTemplatesView })
  )
)
