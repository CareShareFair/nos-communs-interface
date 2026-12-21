'use client'

// Backward-compatibility catch-all for legacy `/c/:slug/settings/:step` links.
// Static hub segments (media, insurance, booking-documents) take priority; any
// other step falls back to the General settings page.
import { clientPage } from '../../../../../../_lib/clientPage'

export default clientPage(() =>
  import('@/components/views/circles/my/settings/CommunityGeneralSettingsView').then(
    (m) => ({
      default: m.CommunityGeneralSettingsPage,
    })
  )
)
