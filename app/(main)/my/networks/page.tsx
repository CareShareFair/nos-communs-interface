'use client'

import { authedPage } from '../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/networks/my/MyNetworksView').then((m) => ({
    default: m.MyNetworksView,
  }))
)
