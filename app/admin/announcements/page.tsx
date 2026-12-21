'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin/announcements/AdminAnnouncementsView').then(
    (m) => ({ default: m.AdminAnnouncementsView })
  )
)
