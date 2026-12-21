'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/circles/my/settings/CommunityInsuranceSettingsView').then(
    (m) => ({
      default: m.CommunityInsuranceSettingsPage,
    })
  )
)
