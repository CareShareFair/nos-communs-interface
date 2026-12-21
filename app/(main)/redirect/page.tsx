'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/RedirectView').then((m) => ({
    default: m.RedirectView,
  }))
)
