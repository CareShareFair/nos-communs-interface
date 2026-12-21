'use client'

import { clientPage } from '../../../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/contracts/templates/editor/CommunityContractTemplateEditorPage').then(
    (m) => ({
      default: m.CommunityContractTemplateEditorPage,
    })
  )
)
