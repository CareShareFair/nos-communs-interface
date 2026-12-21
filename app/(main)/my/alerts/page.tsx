'use client'

import { authedPage } from '../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/pooling/my/alerts/MyAlertsView').then((m) => ({
    default: m.MyAlertsView,
  }))
)
