'use client'

import { clientPage } from '../../../_lib/clientPage'

// Interactive client view (unchanged behavior: client-only via clientPage). The
// parent server page adds SSR `generateMetadata`; the view reads the slug param.
export default clientPage(() =>
  import('@/components/views/circles/CommunitiesShowView').then((m) => ({
    default: m.CommunitiesShowView,
  }))
)
