import { Input, Stack, Text } from '@chakra-ui/react'
import type { UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import type { LastLoginMethod } from '@/auth/lastLoginMethod'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { LoginPrimaryButton } from './LoginPrimaryButton'
import { AgentDomainNotice } from './sso/AgentDomainNotice'
import { NetworkSsoProviderPanel } from './sso/NetworkSsoProviderPanel'
import { SocialProvidersRow } from './sso/SocialProvidersRow'
import { SsoDivider } from './sso/SsoButtons'
import type { SsoLoginOptionView } from './sso/ssoProviderKind'
import { resolveSsoProviderKind } from './sso/ssoProviderKind'

interface CredentialsFormValues {
  email: string
  password: string
}

interface LoginCredentialsStepProps {
  form: UseFormReturn<CredentialsFormValues>
  /** Provider bound to the typed domain (already feature-gated), or null. */
  option: SsoLoginOptionView | null
  detectedDomain: string | null
  submitting: boolean
  onEmailChange: (email: string) => void
  onProviderSignin: () => void
  onSocialSignin: (alias: string) => void
  /** Method that succeeded last time on this browser, driving the "last used" badges. */
  lastMethod: LastLoginMethod | null
}

/**
 * The generic login card: email + password up front, then "or continue with" and every
 * available provider.
 *
 * Discovery is ADDITIVE here, unlike the network-branded page: when the typed domain matches a
 * provider (ProConnect, a network's own connector), its button joins the list next to Google —
 * the password form never goes away and never gates anything. One `<form>`, so autofill and
 * password managers see a classic credentials form from the first paint.
 */
export const LoginCredentialsStep = ({
  form,
  option,
  detectedDomain,
  submitting,
  onEmailChange,
  onProviderSignin,
  onSocialSignin,
  lastMethod,
}: LoginCredentialsStepProps) => {
  const { t } = useTranslation()

  const lastUsedSsoAlias =
    lastMethod?.type === 'sso' ? lastMethod.idpAlias : null

  return (
    <Stack gap={3.5}>
      <Field
        label={t('login.form.email.label')}
        invalid={form.formState.errors.email !== undefined}
        errorText={
          form.formState.errors.email?.type === 'required'
            ? t('login.form.email.error')
            : form.formState.errors.email?.message
        }
      >
        <Input
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t('login.form.email.placeholder')}
          {...form.register('email', {
            required: true,
            pattern: {
              value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
              message: t('login.form.email.error'),
            },
            onChange: (e) => {
              onEmailChange(e.target.value)
            },
          })}
        />
      </Field>

      <Field
        label={t('login.form.password.label')}
        invalid={form.formState.errors.password !== undefined}
        errorText={
          form.formState.errors.password
            ? t('login.form.password.required')
            : undefined
        }
      >
        <PasswordInput
          autoComplete="current-password"
          {...form.register('password', { required: true })}
        />
      </Field>

      <Link to={UserRoutes.ForgotPassword}>
        <Text
          fontSize="13px"
          textAlign="right"
          textDecoration="underline"
          color="brand.fg"
        >
          {t('login.forgotPassword')}
        </Text>
      </Link>

      <LoginPrimaryButton
        loading={submitting}
        lastUsed={lastMethod?.type === 'password'}
      >
        {t('login.form.button')}
      </LoginPrimaryButton>

      <SsoDivider label={t('login.sso.orContinueWith')} />

      {/* Always mounted, even when empty: a live region that mounts and unmounts per keystroke
          either loses announcements or spams them. */}
      <AgentDomainNotice
        domain={detectedDomain}
        kind={option ? resolveSsoProviderKind(option) : 'CustomOidc'}
      />

      {/* The provider detected from the typed domain joins the list, first — it is the most
          relevant door for this visitor, but never the only one. */}
      {option ? (
        <NetworkSsoProviderPanel
          option={option}
          onClick={onProviderSignin}
          loading={submitting}
          lastUsed={
            lastUsedSsoAlias !== null && lastUsedSsoAlias === option.idpAlias
          }
        />
      ) : null}

      {/* FranceConnect is deliberately absent — not even as "coming soon". The integration is
          not wired, and the DSFR charter forbids shrinking its button into a pill, so it will
          come back as a full DsfrConnectButton the day it works (the component and its story
          are kept for that). */}
      <SocialProvidersRow
        onSelect={onSocialSignin}
        loading={submitting}
        lastUsedAlias={lastUsedSsoAlias}
      />
    </Stack>
  )
}
