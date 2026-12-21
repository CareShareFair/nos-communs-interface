'use client'

import { clientPage } from '../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/my/material/MyMaterialsView').then(
    (m) => ({ default: m.MyMaterialsPage })
  )
)
