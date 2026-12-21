import { randomTrans } from '@utils/random'
import { useQueryState } from 'nuqs'
import React, { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { client } from '@/apollo/main/client'
import type { LastLoginMethod } from '@/auth/lastLoginMethod'
import { writeLastLoginMethod } from '@/auth/lastLoginMethod'
import {
  isLikelyAuthInfrastructureFailure,
  isLoginServiceUnavailableError,
} from '@/auth/loginInfrastructureErrors'
import { sanitizeReturnUrl } from '@/auth/ssoRedirect'
import { useAuth } from '@/auth/useAuth'
import { ColorMode, useColorMode } from '@/components/ui/color-mode'
import { env } from '@/config/env'
import { useTracking } from '@/hooks/useTracking'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'
import { notifyServiceLikelyDownFromLoginError } from '@/services/serviceReachabilityMonitor'

import { LoginCredentialsStep } from './LoginCredentialsStep'
import { LoginOtpStep } from './LoginOtpStep'
import { loginRedirectFrom } from './loginRedirect'
import type { SsoLoginOptionView } from './sso/ssoProviderKind'
import {
  dedicatedLoginUrl,
  resolveSsoProviderKind,
} from './sso/ssoProviderKind'
import { useLoginSsoOption } from './useLoginSsoOption'

type CredentialsFormValues = {
  email: string
  password: string
}

type OtpFormValues = {
  otp: string
}

interface LoginFormProps {
  /**
   * Lets the surrounding view brand itself once the typed address reveals which network the
   * user belongs to (logo + "Sign in to <network>").
   */
  onDiscoveredOptionChange?: (option: SsoLoginOptionView | null) => void
  /** Method that succeeded last time on this browser, driving the "last used" badges. */
  lastMethod?: LastLoginMethod | null
}

export const LoginForm = ({
  onDiscoveredOptionChange,
  lastMethod = null,
}: LoginFormProps = {}) => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [fromParam] = useQueryState('from')
  const auth = useAuth()
  const { setColorMode } = useColorMode()
  const { captureEvent } = useTracking()

  const [phase, setPhase] = useState<'credentials' | 'otp'>('credentials')
  const [otpUiKey, setOtpUiKey] = useState(0)
  const [pendingCredentials, setPendingCredentials] = useState<{
    email: string
    password: string
  } | null>(null)

  const credentialsForm = useForm<CredentialsFormValues>({
    defaultValues: { email: '', password: '' },
  })

  const otpForm = useForm<OtpFormValues>({
    defaultValues: { otp: '' },
  })

  const { option, detectedDomain, onEmailChange } = useLoginSsoOption({
    enabled: phase === 'credentials',
  })

  // Kept in a ref so the reporting effect doesn't re-run just because the parent passed a fresh
  // closure (the common case: an inline arrow in the view).
  const reportRef = useRef(onDiscoveredOptionChange)
  reportRef.current = onDiscoveredOptionChange
  useEffect(() => {
    reportRef.current?.(option)
  }, [option])

  /** Single assembly point for every SSO redirect, so none of them can forget the returnUrl. */
  const startSsoRedirect = (alias: string, method: string) => {
    captureEvent('login_attempt', { method })
    // The last-used badge is NOT written here: the redirect may still fail or be cancelled on
    // the IdP side. It is written in OidcCallbackView, once the code exchange succeeded.
    void auth.signinWithProvider(alias, {
      returnUrl: loginRedirectFrom(fromParam),
      loginHint: credentialsForm.getValues('email') || undefined,
    })
  }

  const handleProviderSignin = () => {
    if (!option) {
      return
    }

    // A network served as a dedicated space is logged into on its own domain, not here.
    // Starting the SSO redirect from the shared platform would authenticate the person and
    // then pin them straight back out on arrival, which reads as a broken account rather than
    // as "you are in the wrong place". Sending them across is the whole point of the field.
    const dedicated = dedicatedLoginUrl(option)
    if (dedicated) {
      captureEvent('login_attempt', { method: 'sso_dedicated_domain' })
      // The email is deliberately not carried over: it would land in another origin's access
      // logs for no gain, since the visitor is about to type it on a page that asks for it.
      window.location.assign(dedicated)

      return
    }

    startSsoRedirect(
      option.idpAlias,
      resolveSsoProviderKind(option) === 'ProConnect'
        ? 'sso_proconnect'
        : 'sso_network'
    )
  }

  const handleSocialSignin = (alias: string) => {
    startSsoRedirect(alias, `sso_${alias}`)
  }

  useEffect(() => {
    if (auth.loading) {
      return
    }
    if (auth.user && auth.token) {
      if (auth.user.settings?.themeMode) {
        setColorMode(auth.user.settings.themeMode.toLowerCase() as ColorMode)
      }
      if (auth.user.settings?.language) {
        i18n.changeLanguage(auth.user.settings.language)
      }
      // `fromParam` is attacker-controlled (`?from=` query string): sanitize
      // before navigating so a crafted absolute/protocol-relative URL can't
      // turn a successful password login into an open redirect. The SSO
      // paths below sanitize downstream, inside `beginSsoRedirect`.
      const target =
        sanitizeReturnUrl(loginRedirectFrom(fromParam)) ?? PoolingRoutes.Search
      document.body.scrollTop = 0
      document.documentElement.scrollTop = 0
      navigate(target, { replace: true })
    }
  }, [
    auth.loading,
    auth.user,
    auth.token,
    navigate,
    fromParam,
    setColorMode,
    i18n,
  ])

  const resetToCredentials = () => {
    setPhase('credentials')
    setPendingCredentials(null)
    otpForm.reset({ otp: '' })
  }

  const onSubmitCredentials = async (values: CredentialsFormValues) => {
    captureEvent('login_attempt', {
      method: 'password',
      redirect_from: loginRedirectFrom(fromParam) || 'direct',
    })

    const checkTotpPromise = (async () => {
      try {
        const apiUrl = (env.API_URL as string).replace(/\/$/, '')
        const res = await fetch(
          `${apiUrl}/isTwoFactorEnabled?email=${encodeURIComponent(values.email.trim())}`
        )
        if (!res.ok) return false
        const json = await res.json()
        return json?.isTwoFactorEnabled === true
      } catch {
        return false
      }
    })()

    try {
      await client.clearStore()
      await auth.signinWithPassword(values.email, values.password)
      // Only once the grant actually returned tokens: a failed attempt must not claim the
      // "last used" badge.
      writeLastLoginMethod({ type: 'password' })
    } catch (e) {
      captureEvent('login_error', {
        method: 'password',
        error_message: e instanceof Error ? e.message : String(e),
      })
      if (
        isLoginServiceUnavailableError(e) ||
        isLikelyAuthInfrastructureFailure(e)
      ) {
        toast.error(t('login.toast.serviceUnavailable'))
        notifyServiceLikelyDownFromLoginError(e)
        return
      }

      const isTotpEnabled = await checkTotpPromise

      if (isTotpEnabled) {
        setPendingCredentials({
          email: values.email.trim(),
          password: values.password,
        })
        setOtpUiKey((k) => k + 1)
        setPhase('otp')
        otpForm.reset({ otp: '' })
      } else {
        toast.error(
          e instanceof Error
            ? e.message
            : randomTrans(t, 'login.toast.error', 5)
        )
      }
    }
  }

  const onSubmitOtp = async (values: OtpFormValues) => {
    if (!pendingCredentials) {
      return
    }
    const otpRaw = values.otp.replace(/\s+/g, '')

    captureEvent('login_attempt', {
      method: 'password_otp',
      redirect_from: loginRedirectFrom(fromParam) || 'direct',
    })

    try {
      await client.clearStore()
      await auth.signinWithPassword(
        pendingCredentials.email,
        pendingCredentials.password,
        otpRaw
      )
      writeLastLoginMethod({ type: 'password' })
    } catch (e) {
      captureEvent('login_error', {
        method: 'password_otp',
        error_message: e instanceof Error ? e.message : String(e),
      })
      if (
        isLoginServiceUnavailableError(e) ||
        isLikelyAuthInfrastructureFailure(e)
      ) {
        toast.error(t('login.toast.serviceUnavailable'))
        notifyServiceLikelyDownFromLoginError(e)
        resetToCredentials()
        return
      }
      toast.error(
        e instanceof Error ? e.message : randomTrans(t, 'login.toast.error', 5)
      )
    }
  }

  const credentialsSubmitting =
    credentialsForm.formState.isSubmitting || auth.loading
  const otpSubmitting = otpForm.formState.isSubmitting || auth.loading

  if (phase === 'otp' && pendingCredentials) {
    return (
      <form onSubmit={otpForm.handleSubmit(onSubmitOtp)} noValidate>
        <LoginOtpStep
          form={otpForm}
          email={pendingCredentials.email}
          uiKey={otpUiKey}
          submitting={otpSubmitting}
          onSubmit={() => void otpForm.handleSubmit(onSubmitOtp)()}
          onBack={resetToCredentials}
        />
      </form>
    )
  }

  return (
    <form
      onSubmit={credentialsForm.handleSubmit(onSubmitCredentials)}
      noValidate
    >
      <LoginCredentialsStep
        form={credentialsForm}
        option={option}
        detectedDomain={detectedDomain}
        submitting={credentialsSubmitting}
        onEmailChange={onEmailChange}
        onProviderSignin={handleProviderSignin}
        onSocialSignin={handleSocialSignin}
        lastMethod={lastMethod}
      />
    </form>
  )
}
