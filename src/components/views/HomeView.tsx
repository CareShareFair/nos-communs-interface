import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AuthenticatedHomeContent } from '@/components/views/HomeView/AuthenticatedContent/AuthenticatedHomeContent'
import { env, isTenantHost } from '@/config/env'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Navigate } from '@/routing'

export const HomeView = () => {
  const { t } = useTranslation()
  const auth = useAuth()
  const { isNetwork } = useContext()
  const { generateContextualPath } = useContextualPath()

  if (auth.loading) {
    return <FullScreenLoader />
  }

  if (auth.user && isNetwork) {
    return <Navigate to={generateContextualPath('dashboard')} replace />
  }

  if (auth.user) {
    return (
      <>
        <Meta title={t('home.title')} />
        <AuthenticatedHomeContent />
      </>
    )
  }

  // Unauthenticated. A token still present means the user query hasn't resolved
  // yet (e.g. expired but not yet cleared) — wait rather than bounce prematurely;
  // the session-lost path will null the token and re-render here.
  if (auth.token) {
    return <FullScreenLoader />
  }

  // No session: send visitors to the marketing site when configured, otherwise
  // straight to the login page.
  //
  // Never from a dedicated space's own domain. Communo's shop window is not that
  // network's, and someone who typed their space's address is asking for their
  // space — bouncing them to www would drop them out of it, with nothing on the
  // page to explain where they went or how to get back.
  if (env.WEB_URL && !isTenantHost()) {
    window.location.replace(env.WEB_URL as string)
    return null
  }

  return <Navigate to={UserRoutes.Login} replace />
}
