'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/resetPassword/ForgotPasswordView').then((m) => ({
    default: m.ForgotPasswordView,
  }))
)
