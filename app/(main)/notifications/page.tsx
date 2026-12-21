'use client'

import { authedPage } from '../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/notifications/MyNotificationsView').then((m) => ({
    default: m.MyNotificationsView,
  }))
)
