'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/admin/journal/AdminJournalPage').then((m) => ({
    default: m.AdminJournalPage,
  }))
)
