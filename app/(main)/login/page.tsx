'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/accountManagement/login/LoginView').then((m) => ({
    default: m.LoginView,
  }))
)
