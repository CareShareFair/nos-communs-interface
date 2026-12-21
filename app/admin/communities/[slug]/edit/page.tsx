'use client'

import { authedPage } from '../../../../_lib/clientPage'
import { grantAdminCommunityEdit } from '@/routes/_hooks/requireAuthGrants'

export default authedPage(
  () =>
    import('@/components/views/admin/communities/AdminCommunitiesEditView').then(
      (m) => ({ default: m.AdminCommunitiesEditView })
    ),
  { grant: grantAdminCommunityEdit }
)
