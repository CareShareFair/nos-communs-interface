'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/networks/my/settings/NetworkSubscriptionSettingsView').then(
    (m) => ({
      default: m.NetworkSubscriptionSettingsPage,
    })
  )
)
