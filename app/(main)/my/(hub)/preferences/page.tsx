'use client'

import { authedPage } from '../../../../_lib/clientPage'

export default authedPage(() =>
  import('@/components/views/accountManagement/preferences/MyPreferencesView').then(
    (m) => ({ default: m.MyPreferencesPage })
  )
)
