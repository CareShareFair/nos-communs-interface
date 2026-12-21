'use client'

import { clientPage } from '../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/circles/my/CommunityMembersView').then((m) => ({
    default: m.CommunityMembersPage,
  }))
)
