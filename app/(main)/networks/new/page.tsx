'use client'

import { authedPage } from '../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/networks/new/NetworkNewWizard').then((m) => ({
    default: m.NetworkNewWizardView,
  }))
)
