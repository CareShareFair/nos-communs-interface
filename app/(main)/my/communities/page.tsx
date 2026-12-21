'use client'

import { authedPage } from '../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/circles/my/MyCommunitiesView').then((m) => ({
    default: m.MyCommunitiesView,
  }))
)
