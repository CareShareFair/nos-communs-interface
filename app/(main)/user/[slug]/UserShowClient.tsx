'use client'

import { clientPage } from '../../../_lib/clientPage'

// Interactive client profile view (unchanged; client-only via clientPage).
export default clientPage(() =>
  import('@/components/views/user/ProfileView').then((m) => ({
    default: m.ProfileView,
  }))
)
