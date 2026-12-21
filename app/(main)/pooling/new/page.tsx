'use client'

import { authedPage } from '../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/MaterialNewView').then((m) => ({
    default: m.MaterialNewView,
  }))
)
