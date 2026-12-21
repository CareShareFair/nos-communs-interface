'use client'

import { clientPage } from '../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/admin').then((m) => ({ default: m.AdminView }))
)
