'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/circles/my/settings/CommunityMediaSettingsView').then(
    (m) => ({
      default: m.CommunityMediaSettingsPage,
    })
  )
)
