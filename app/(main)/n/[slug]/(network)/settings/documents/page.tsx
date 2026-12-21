'use client'

import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/networks/my/settings/documents/NetworkDocumentsSettingsView').then(
    (m) => ({
      default: m.NetworkDocumentsSettingsView,
    })
  )
)
