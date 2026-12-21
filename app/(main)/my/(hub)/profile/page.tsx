'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/accountManagement/profile/MyProfileView').then(
    (m) => ({ default: m.MyProfilePage })
  )
)
