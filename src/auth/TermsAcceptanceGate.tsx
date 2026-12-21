'use client'

import { mustAcceptTerms } from '@/auth/termsAcceptance'
import { useAuth } from '@/auth/useAuth'
import { TermsAcceptanceDialog } from '@/components/views/accountManagement/terms/TermsAcceptanceDialog'
import { useLocation } from '@/routing'

/**
 * Global gate (mounted once, next to the auth provider, so it covers every shell): shows the
 * non-closeable terms-of-use dialog to a signed-in user who has not accepted the version in
 * force — accounts older than the acceptance record, accounts created through SSO, and
 * everybody again whenever the terms change.
 */
export const TermsAcceptanceGate = () => {
  const auth = useAuth()
  const location = useLocation()

  const required = mustAcceptTerms({
    loading: auth.loading,
    user: auth.user,
    impersonating: auth.isImpersonationExchangeSession,
    pathname: location.pathname,
  })

  return required ? <TermsAcceptanceDialog /> : null
}
