'use client'

import { clientPage } from '../../../_lib/clientPage'

// OIDC redirect target. Must run client-side: reads the code/state from the URL
// and completes the sign-in via AuthProvider. redirect_uri stays
// `${window.location.origin}/auth/callback` (keycloakUserManager).
export default clientPage(() =>
  import('@/components/views/accountManagement/auth/OidcCallbackView').then(
    (m) => ({
      default: m.OidcCallbackView,
    })
  )
)
