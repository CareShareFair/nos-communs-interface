'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/auth/LogoutView').then((m) => ({
    default: m.LogoutView,
  }))
)
