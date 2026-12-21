'use client'

import { clientPage } from '../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/networks/my/MyNetworksView').then((m) => ({
    default: m.MyNetworksPage,
  }))
)
