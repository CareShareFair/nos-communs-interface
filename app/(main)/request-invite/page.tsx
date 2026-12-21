'use client'

import { clientPage } from '../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/accountManagement/requestInvite/RequestInviteView').then(
    (m) => ({
      default: m.RequestInviteView,
    })
  )
)
