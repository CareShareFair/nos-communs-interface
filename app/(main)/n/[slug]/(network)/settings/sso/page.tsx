'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/networks/my/settings/NetworkSsoSettingsView').then(
    (m) => ({
      default: m.NetworkSsoSettingsPage,
    })
  )
)
