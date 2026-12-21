'use client'

import { clientPage } from '../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/pooling/show/MaterialShowView').then((m) => ({
    default: m.MaterialShowView,
  }))
)
