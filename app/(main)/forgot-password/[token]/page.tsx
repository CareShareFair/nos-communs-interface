'use client'

import { clientPage } from '../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/resetPassword/ForgotPasswordResetView').then(
    (m) => ({
      default: m.ForgotPasswordResetView,
    })
  )
)
