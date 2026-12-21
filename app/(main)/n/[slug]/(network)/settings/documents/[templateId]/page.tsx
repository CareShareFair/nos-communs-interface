'use client'

import { clientPage } from '../../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/contracts/templates/editor/NetworkContractTemplateEditorPage').then(
    (m) => ({
      default: m.NetworkContractTemplateEditorPage,
    })
  )
)
