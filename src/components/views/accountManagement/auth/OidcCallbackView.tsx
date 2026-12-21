import { Button, Flex, Heading, Text, VStack } from '@chakra-ui/react'
import type { User } from 'oidc-client-ts'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  clearBrowserImpersonationSession,
  configureSilentRenewForOidcUser,
  isExchangeIssuedOidcUser,
} from '@/auth/keycloakExchangeSession'
import { getKeycloakUserManager } from '@/auth/keycloakUserManager'
import { writeLastLoginMethod } from '@/auth/lastLoginMethod'
import { clearPreImpersonationOidcSnapshot } from '@/auth/preImpersonationOidcSnapshot'
import { isSsoRedirectState, sanitizeReturnUrl } from '@/auth/ssoRedirect'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useNavigate } from '@/routing'

declare global {
  interface Window {
    /**
     * Single signinCallback promise per navigation (avoids double code exchange).
     * Each effect mount attaches its own .then (React 18 Strict Mode).
     */
    __COMMUNO_OIDC_SIGNIN_CALLBACK_PROMISE__?: Promise<User | void>
  }
}

function clearSharedSigninCallbackPromise(): void {
  delete window.__COMMUNO_OIDC_SIGNIN_CALLBACK_PROMISE__
}

export const OidcCallbackView = () => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  // Only tracks whether a (non-cancellation) error occurred — the technical
  // detail is logged via console.error, never shown to the user, to avoid
  // leaking internal/library error messages on the sign-in screen.
  const [hasError, setHasError] = useState(false)
  const [isUserCancelled, setIsUserCancelled] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    // Read once, up front — reused in the .catch below to tell a deliberate
    // "user clicked cancel on the IdP consent screen" from a real failure.
    const errorParam = params.get('error')

    if (!params.has('code') && !params.has('error')) {
      console.error(
        'OIDC callback: invalid sign-in response (missing OAuth code or error parameter).'
      )
      setHasError(true)
      return
    }

    const um = getKeycloakUserManager()
    if (!window.__COMMUNO_OIDC_SIGNIN_CALLBACK_PROMISE__) {
      window.__COMMUNO_OIDC_SIGNIN_CALLBACK_PROMISE__ = um.signinCallback()
    }

    const p = window.__COMMUNO_OIDC_SIGNIN_CALLBACK_PROMISE__
    let cancelled = false

    void p
      .then((user) => {
        clearSharedSigninCallbackPromise()
        if (cancelled) return
        if (window.self === window.top && user) {
          if (!isExchangeIssuedOidcUser(user)) {
            clearBrowserImpersonationSession()
            clearPreImpersonationOidcSnapshot()
          }
          configureSilentRenewForOidcUser(user)
          if (isSsoRedirectState(user.state)) {
            // The ONE place the SSO "last used" badge is earned: the code exchange succeeded,
            // so this method demonstrably works on this browser. Initiating a redirect (which
            // can be cancelled on the IdP) never writes it.
            writeLastLoginMethod({ type: 'sso', idpAlias: user.state.idpHint })
          }
          // SSO flows (signinWithProvider) round-trip the intended post-login
          // destination through `state`; plain flows fall back to home.
          const target = isSsoRedirectState(user.state)
            ? (sanitizeReturnUrl(user.state.returnUrl) ?? '/')
            : '/'
          navigate(target, { replace: true })
        }
      })
      .catch((e: unknown) => {
        clearSharedSigninCallbackPromise()
        if (cancelled) return
        if (errorParam === 'access_denied') {
          // The user cancelled on the IdP's consent/login screen — not an
          // application failure, so show a soft message rather than a hard error.
          setIsUserCancelled(true)
          return
        }
        // Log the technical detail for debugging (oidc-client-ts errors, code
        // reuse, etc.) but never render it to the user — the UI only shows a
        // generic, translated message.
        console.error('OIDC sign-in callback failed:', e)
        setHasError(true)
      })

    return () => {
      cancelled = true
    }
  }, [navigate])

  if (hasError || isUserCancelled) {
    return (
      <Flex height="100vh" width="100%" justify="center" align="center" px={4}>
        <VStack gap={4} textAlign="center" maxW="sm">
          <Heading size="lg">{t('login.sso.callback.errorTitle')}</Heading>
          <Text color="fg.muted">
            {t(
              isUserCancelled
                ? 'login.sso.callback.errorCancelled'
                : 'login.sso.callback.errorBody'
            )}
          </Text>
          <Link to={UserRoutes.Login}>
            <Button>{t('login.sso.callback.backToLogin')}</Button>
          </Link>
        </VStack>
      </Flex>
    )
  }

  return <FullScreenLoader />
}
