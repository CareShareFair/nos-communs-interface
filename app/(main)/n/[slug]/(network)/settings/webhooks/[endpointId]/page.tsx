'use client'

import { clientPage } from '../../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/networks/my/settings/webhooks/NetworkWebhookDetailView').then(
    (m) => ({
      default: m.NetworkWebhookDetailView,
    })
  )
)
