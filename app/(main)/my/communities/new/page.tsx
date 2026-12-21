'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/circles/my/CommunityNewView').then((m) => ({
    default: m.CommunityNewView,
  }))
)
