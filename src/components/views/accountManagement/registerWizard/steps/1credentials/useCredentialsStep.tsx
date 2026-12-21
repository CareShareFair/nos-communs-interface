import { Flex, Input, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import { GlobalState, useStateMachine } from 'little-state-machine'
import { useQueryState } from 'nuqs'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { RequiredLabel } from '@/components/atoms/Form/RequiredLabel'
import { SocialProvidersRow } from '@/components/molecules/Form/AccountManagement/Login/sso/SocialProvidersRow'
import { SsoDivider } from '@/components/molecules/Form/AccountManagement/Login/sso/SsoButtons'
import { useVisibleSocialProviders } from '@/components/molecules/Form/AccountManagement/Login/sso/useVisibleSocialProviders'
import { PrevNextNav } from '@/components/molecules/Pager/PrevNextNav'
import { ImagePlaceholder } from '@/components/templates/image-placeholder'
import { Checkbox } from '@/components/ui/checkbox'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { RegisterWizardCredentialsFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import { legalLinkComponents } from '@/components/views/accountManagement/terms/LegalLinks'
import { useStepWizard } from '@/components/wizard/StepWizardContext'
import { env } from '@/config/env'
import { useTracking } from '@/hooks/useTracking'

import { FIELD_TO_STEP } from '../../errorMapper'

const META = () => {
  const { t } = useTranslation()
  return {
    title: t('register.wizard.credentials.title'),
    description: t('register.wizard.credentials.description'),
    right: <ImagePlaceholder image={'/photos/community-blured.webp'} />,
  }
}

export const useCredentialsStep = () => {
  const { t } = useTranslation()
  const { next } = useStepWizard()
  const { captureEvent } = useTracking()
  const auth = useAuth()
  const [iParam] = useQueryState('i')
  const updateCredentials = (
    state: GlobalState,
    payload: RegisterWizardCredentialsFormData
  ) => {
    return {
      ...state,
      credentials: {
        ...state.credentials,
        ...payload,
      },
    }
  }

  const updateErrors = (
    state: GlobalState,
    payload: Record<string, string> | undefined
  ) => {
    return {
      ...state,
      errors: payload,
    }
  }

  const { state, actions } = useStateMachine({
    actions: { updateCredentials, updateErrors },
  })
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterWizardCredentialsFormData>({
    defaultValues: {
      email: state.credentials.email,
      acceptTerms: state.credentials.acceptTerms === true,
    },
  })

  useEffect(() => {
    if (state.errors) {
      Object.entries(state.errors).forEach(([field, message]) => {
        if (FIELD_TO_STEP[field] === 1) {
          setError(field as any, { type: 'manual', message })
        }
      })
    }
  }, [state.errors, setError])

  // Using REST endpoint /isEmailAvailable to check for email availability

  const onSubmit = async (data: RegisterWizardCredentialsFormData) => {
    // No address in the payload. The person filling this form is not a user yet and has
    // agreed to nothing; sending their email to a third-party analytics service is a
    // disclosure the funnel does not need. PostHog already correlates the steps of one
    // session, which is the only thing these events are for.
    captureEvent('registration_credentials_started', {
      step: 'credentials',
    })

    actions.updateCredentials(data)

    try {
      const apiUrl = env.API_URL
      const res = await fetch(
        `${apiUrl}/isEmailAvailable?email=${encodeURIComponent(data.email)}`
      )
      if (!res.ok) throw new Error('Network error')
      const json = await res.json()

      if (json?.isAvailable === true) {
        captureEvent('registration_credentials_success', {
          step: 'credentials',
        })
        actions.updateErrors(undefined)
        next()
      } else {
        captureEvent('registration_credentials_error', {
          error_message: 'Email already exists',
          step: 'credentials',
        })
        setError('email', {
          type: 'manual',
          message: t('register.wizard.credentials.fields.email.alreadyExists'),
        })
      }
    } catch (error: any) {
      captureEvent('registration_credentials_error', {
        error_message: error?.message,
        step: 'credentials',
      })
      toast.error(t('register.guided.emailCheckError'))
    }
  }

  // Same providers as the login screen, same feature flags: signing up with a provider that
  // then disappears from /login would lock the account out.
  const socialProviders = useVisibleSocialProviders()
  // SSO sign-up short-circuits the wizard (JIT provisioning on the back), so an invitation
  // context (community/network) could not be reattached in v1. Hiding the buttons when `?i=`
  // is present is the lesser evil and is reversible once invitation reattachment is supported.
  const hasInvitation = Boolean(iParam)
  const showSocialSso =
    !hasInvitation &&
    socialProviders.some((provider) => provider.alias !== null)

  const handleSocialSignup = (alias: string) => {
    captureEvent('register_attempt', { method: `sso_${alias}` })
    void auth.signinWithProvider(alias, { returnUrl: '/' })
  }

  const left = (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Stack
        gap={{ base: '6', md: '8' }}
        bg={useColorModeValue('white', 'gray.800')}
        p="8"
        rounded="2xl"
        shadow="lg"
      >
        <Stack gap={{ base: '4', md: '6' }}>
          {showSocialSso ? (
            <>
              <SocialProvidersRow onSelect={handleSocialSignup} />
              <Text fontSize="sm" color="fg.muted" textAlign="center">
                {t('register.wizard.credentials.fields.acceptTerms.sso')}
              </Text>
              <SsoDivider />
            </>
          ) : null}
          <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.credentials.fields.email.label')}
                </RequiredLabel>
              }
              errorText={errors.email?.message}
            >
              <Input
                size="lg"
                {...register('email', {
                  required: t('nosCommuns.inscription.champObligatoire'),
                })}
              />
            </Field>
            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.credentials.fields.password.label')}
                </RequiredLabel>
              }
              // Nos Communs (lot A) : la règle du mot de passe est dite avant l'erreur.
              helperText={t(
                'register.wizard.credentials.fields.password.helperText'
              )}
              errorText={errors.password?.message}
            >
              <PasswordInput
                size="lg"
                {...register('password', {
                  required: t('nosCommuns.inscription.champObligatoire'),
                  minLength: {
                    value: 8,
                    message: t(
                      'register.wizard.credentials.fields.password.helperText'
                    ),
                  },
                })}
                autoComplete="new-password"
              />
            </Field>
          </SimpleGrid>
          <Field
            invalid={Boolean(errors.acceptTerms)}
            errorText={errors.acceptTerms?.message}
          >
            <Controller
              control={control}
              name="acceptTerms"
              rules={{
                validate: (value) =>
                  value === true ||
                  t('register.wizard.credentials.fields.acceptTerms.required'),
              }}
              render={({ field }) => (
                <Checkbox
                  ref={field.ref}
                  checked={field.value === true}
                  onCheckedChange={(event) =>
                    field.onChange(event.checked === true)
                  }
                  invalid={Boolean(errors.acceptTerms)}
                  alignItems="flex-start"
                >
                  <Trans
                    i18nKey="register.wizard.credentials.fields.acceptTerms.label"
                    components={legalLinkComponents}
                  />
                </Checkbox>
              )}
            />
          </Field>
        </Stack>
        <Flex justify={'center'}>
          <PrevNextNav
            next={{
              type: 'submit',
            }}
          />
        </Flex>
      </Stack>
    </form>
  )

  return {
    ...META(),
    left,
  }
}
