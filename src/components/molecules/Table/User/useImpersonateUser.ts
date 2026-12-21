import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useApolloClient, useLazyQuery } from '@apollo/client/react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  clearImpersonationAdminExitPending,
  configureSilentRenewForOidcUser,
  hasBrowserImpersonationSessionFlag,
  markBrowserImpersonationSession,
  markImpersonationAdminExitPending,
} from '@/auth/keycloakExchangeSession'
import { oidcUserFromKeycloakTokens } from '@/auth/keycloakLegacyBridgeLogin'
import { getKeycloakUserManager } from '@/auth/keycloakUserManager'
import { savePreImpersonationOidcSnapshot } from '@/auth/preImpersonationOidcSnapshot'
import { useAuth } from '@/auth/useAuth'
import { useSwitchContextState } from '@/contexts/SwitchContextContext'
import {
  ImpersonateUserDocument,
  ImpersonateUserQuery,
} from '@/graphql/api/generated'
import { StaticPagesRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'

function keycloakTokensFromImpersonateUser(
  user: NonNullable<ImpersonateUserQuery['impersonateUser']>
) {
  if (!user.token) {
    return null
  }
  const nowSec = Math.floor(Date.now() / 1000)
  const expiresIn =
    typeof user.tokenExpiresAt === 'number' && user.tokenExpiresAt > nowSec
      ? Math.max(30, Math.floor(user.tokenExpiresAt - nowSec))
      : undefined

  return {
    access_token: user.token,
    refresh_token: user.refreshToken ?? undefined,
    expires_in: expiresIn,
  }
}

export const useImpersonateUser = () => {
  const { t } = useTranslation()
  const apolloClient = useApolloClient()
  const navigate = useNavigate()
  const { refreshSession } = useAuth()
  const { setImpersonationExitOverlay } = useSwitchContextState()
  const [loading, setLoading] = useState(false)
  const [impersonateQuery] = useLazyQuery(ImpersonateUserDocument, {
    fetchPolicy: 'network-only',
  })

  const impersonateUser = useCallback(
    async (userEmail: string, userName: string) => {
      const um = getKeycloakUserManager()
      setLoading(true)
      try {
        const { data, error } = await impersonateQuery({
          variables: { email: userEmail.trim() },
        })

        if (error) {
          const msg =
            (CombinedGraphQLErrors.is(error)
              ? error.errors[0]?.message
              : undefined) ??
            error.message ??
            t('admin:accountManagement.users.actions.impersonate.error', {
              defaultValue: 'Could not impersonate this user.',
            })
          toast.error(msg)
          return
        }

        const graphqlUser = data?.impersonateUser
        const tokens = graphqlUser
          ? keycloakTokensFromImpersonateUser(graphqlUser)
          : null

        if (!tokens?.access_token) {
          toast.error(
            t('admin:accountManagement.users.actions.impersonate.noToken', {
              defaultValue: 'The server did not return a token.',
            })
          )
          return
        }

        const oidcUser = oidcUserFromKeycloakTokens(tokens)
        const previousUser = await um.getUser()
        if (
          !hasBrowserImpersonationSessionFlag() &&
          previousUser?.access_token
        ) {
          savePreImpersonationOidcSnapshot(previousUser)
        }
        // Must run before storeUser/events.load: userLoaded updates React token first; otherwise AuthProvider
        // clears the impersonation flag thinking the session is normal.
        markBrowserImpersonationSession()
        // Avoid a one-frame RequireAuth 403 while JWT/currentUser switch to the impersonated user on /admin.
        markImpersonationAdminExitPending()
        setImpersonationExitOverlay(true)
        // resetStore() refetches active admin queries → 403 with the impersonated token and rejects the promise.
        await apolloClient.clearStore()
        await um.storeUser(oidcUser)
        await um.events.load(oidcUser)
        configureSilentRenewForOidcUser(oidcUser)
        navigate(StaticPagesRoutes.Home, { replace: true })
        await refreshSession()

        toast.success(
          t('admin:accountManagement.users.actions.impersonate.success', {
            name: userName,
          })
        )
      } catch (e) {
        console.error('Impersonation error:', e)
        toast.error(
          t('admin:accountManagement.users.actions.impersonate.error', {
            defaultValue: 'Could not impersonate this user.',
          })
        )
      } finally {
        setImpersonationExitOverlay(false)
        clearImpersonationAdminExitPending()
        setLoading(false)
      }
    },
    [
      apolloClient,
      impersonateQuery,
      navigate,
      refreshSession,
      setImpersonationExitOverlay,
      t,
    ]
  )

  return {
    impersonateUser,
    loading,
  }
}
