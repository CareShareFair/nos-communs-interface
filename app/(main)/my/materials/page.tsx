'use client'

import { authedPage } from '../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/material/MyMaterialsView').then(
    (m) => ({ default: m.MyMaterialsView })
  )
)
