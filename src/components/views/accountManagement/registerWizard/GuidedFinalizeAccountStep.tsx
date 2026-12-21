'use client'

import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation } from '@apollo/client/react'
import {
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import { getShortLanguage } from '@utils/language'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Trans, useTranslation } from 'react-i18next'
import { LuArrowLeft, LuArrowRight, LuCheck, LuSparkles } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { RequiredLabel } from '@/components/atoms/Form/RequiredLabel'
import { SocialProvidersRow } from '@/components/molecules/Form/AccountManagement/Login/sso/SocialProvidersRow'
import { SsoDivider } from '@/components/molecules/Form/AccountManagement/Login/sso/SsoButtons'
import { useVisibleSocialProviders } from '@/components/molecules/Form/AccountManagement/Login/sso/useVisibleSocialProviders'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { legalLinkComponents } from '@/components/views/accountManagement/terms/LegalLinks'
import { env } from '@/config/env'
import {
  CommunicationMode,
  RegisterWizardHomeViewDocument,
  ThemeMode,
  WeekStartDay,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { UserRoutes } from '@/routes/_hooks/routes.enum'

import { getViolationsMap } from './errorMapper'
import { type OnboardingDraft, saveOnboardingDraft } from './onboardingDraft'

interface SignupFormData {
  firstname: string
  lastname: string
  email: string
  password: string
  acceptTerms: boolean
}

interface LoginFormData {
  email: string
  password: string
}

interface GuidedFinalizeAccountStepProps {
  draft: OnboardingDraft
  provisioning: boolean
  statusLabel: string | null
  onBack: () => void
  onAuthenticated: () => void
}

/**
 * Step 3: Finalize by creating an account OR signing in to an existing account
 * (or launching immediately if already signed in).
 * The built network/community remains visible on the right.
 */
export const GuidedFinalizeAccountStep = ({
  draft,
  provisioning,
  statusLabel,
  onBack,
  onAuthenticated,
}: GuidedFinalizeAccountStepProps) => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const { captureEvent, captureException } = useTracking()

  const [authTab, setAuthTab] = useState<'signup' | 'login'>('signup')
  const [existingEmailHint, setExistingEmailHint] = useState<string | null>(
    null
  )
  const [isCheckingEmail, setIsCheckingEmail] = useState(false)
  const [isSigningIn, setIsSigningIn] = useState(false)

  const [createUser, { loading: isCreating }] = useMutation(
    RegisterWizardHomeViewDocument
  )

  const signupForm = useForm<SignupFormData>({
    defaultValues: {
      firstname: '',
      lastname: '',
      email: '',
      password: '',
      acceptTerms: false,
    },
  })

  const loginForm = useForm<LoginFormData>({
    defaultValues: {
      email: '',
      password: '',
    },
  })

  const socialProviders = useVisibleSocialProviders()
  const showSocialSso = socialProviders.some(
    (provider) => provider.alias !== null
  )

  const colorPalette = 'brand'
  const isBusy = isCheckingEmail || isCreating || isSigningIn || provisioning

  const switchToLoginWithEmail = (email: string) => {
    loginForm.setValue('email', email)
    setExistingEmailHint(null)
    setAuthTab('login')
  }

  const handleSocialAuth = (alias: string) => {
    saveOnboardingDraft(draft)
    captureEvent('register_attempt', {
      method: `sso_${alias}`,
      audience: draft.audience,
      mode: draft.mode,
    })
    void auth.signinWithProvider(alias, {
      returnUrl: `${UserRoutes.Register}?finalize=1`,
    })
  }

  const onSignupSubmit = async (data: SignupFormData) => {
    if (isBusy) return
    const email = data.email.trim()
    setExistingEmailHint(null)
    saveOnboardingDraft(draft)

    setIsCheckingEmail(true)
    try {
      const res = await fetch(
        `${env.API_URL}/isEmailAvailable?email=${encodeURIComponent(email)}`
      )
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      if (json?.isAvailable !== true) {
        setExistingEmailHint(email)
        setIsCheckingEmail(false)
        return
      }
    } catch (error) {
      console.error(
        '[GuidedFinalizeAccountStep] isEmailAvailable failed',
        error
      )
      toast.error(t('register.guided.emailCheckError'))
      setIsCheckingEmail(false)
      return
    }
    setIsCheckingEmail(false)

    try {
      const result = await createUser({
        variables: {
          input: {
            email,
            password: data.password,
            firstname: data.firstname.trim(),
            lastname: data.lastname.trim(),
            acceptTerms: true,
            templateIds: [],
            settings: {
              themeMode: ThemeMode.System,
              useAbbreviatedName: true,
              preferedCommunicationMode: CommunicationMode.Email,
              weekStartDay: WeekStartDay.Monday,
              language: getShortLanguage(i18n.language),
              currencySymbol: '€',
            },
          },
        },
      })

      if (!result.data?.createUser?.user) {
        toast.error(t('register.wizard.templates.error.createUser'))
        return
      }

      setIsSigningIn(true)
      await auth.signinWithPassword(email, data.password)
      captureEvent('registration_express_completed', {
        audience: draft.audience,
        mode: draft.mode,
      })
      onAuthenticated()
    } catch (error: unknown) {
      console.error('[GuidedFinalizeAccountStep] createUser failed', error)
      captureException(
        error instanceof Error ? error : new Error(String(error))
      )
      const violations = getViolationsMap(error)
      Object.entries(violations).forEach(([field, message]) => {
        const normalized = field.startsWith('input.') ? field.slice(6) : field
        if (
          normalized === 'email' ||
          normalized === 'password' ||
          normalized === 'firstname' ||
          normalized === 'lastname'
        ) {
          signupForm.setError(normalized, { type: 'manual', message })
        }
      })
      const firstError = Object.values(violations)[0]
      toast.error(firstError || t('register.wizard.templates.error.createUser'))
    } finally {
      setIsSigningIn(false)
    }
  }

  const onLoginSubmit = async (data: LoginFormData) => {
    if (isBusy) return
    saveOnboardingDraft(draft)
    setIsSigningIn(true)
    try {
      await auth.signinWithPassword(data.email.trim(), data.password)
      onAuthenticated()
    } catch (error: unknown) {
      console.error(
        '[GuidedFinalizeAccountStep] signinWithPassword failed',
        error
      )
      const message = CombinedGraphQLErrors.is(error)
        ? error.errors[0]?.message
        : undefined
      loginForm.setError('password', {
        type: 'manual',
        message:
          message || t('register.guidedFlow.finalize.invalidCredentials'),
      })
    } finally {
      setIsSigningIn(false)
    }
  }

  // Already signed-in user: one click to create & open!
  if (auth.user) {
    return (
      <Stack gap="6" w="full">
        <HStack
          p="4"
          rounded="2xl"
          borderWidth="1px"
          borderColor="border"
          bg="bg.subtle"
          gap="3"
        >
          <Box
            w="9"
            h="9"
            rounded="full"
            bg="green.subtle"
            color="green.fg"
            display="flex"
            alignItems="center"
            justifyContent="center"
            flexShrink={0}
          >
            <Icon as={LuCheck} boxSize="4" />
          </Box>
          <Stack gap="0">
            <Text textStyle="sm" fontWeight="semibold">
              {t('register.guided.signedInAs', {
                name: auth.user.fullname || auth.user.email,
              })}
            </Text>
            <Text textStyle="xs" color="fg.muted">
              {t('register.guidedFlow.finalize.readyToLaunch', {
                name: draft.name.trim(),
              })}
            </Text>
          </Stack>
        </HStack>

        <Flex justify="space-between" align="center" gap="3">
          <Button
            type="button"
            variant="ghost"
            onClick={onBack}
            disabled={isBusy}
          >
            <LuArrowLeft />
            {t('global:back')}
          </Button>
          <Button
            type="button"
            size="lg"
            rounded="full"
            colorPalette={colorPalette}
            loading={isBusy}
            loadingText={statusLabel ?? undefined}
            onClick={onAuthenticated}
          >
            <LuSparkles />
            {t('register.guidedFlow.finalize.launchCta', {
              name: draft.name.trim(),
            })}
          </Button>
        </Flex>
      </Stack>
    )
  }

  return (
    <Stack gap="5" w="full">
      {/* Mode toggle: Create account vs Sign in */}
      <HStack
        p="1"
        rounded="full"
        bg="bg.subtle"
        borderWidth="1px"
        borderColor="border"
        w="full"
      >
        <Button
          type="button"
          flex="1"
          size="sm"
          rounded="full"
          variant={authTab === 'signup' ? 'solid' : 'ghost'}
          colorPalette={authTab === 'signup' ? colorPalette : 'gray'}
          onClick={() => setAuthTab('signup')}
          disabled={isBusy}
        >
          {t('register.guidedFlow.finalize.tabs.signup')}
        </Button>
        <Button
          type="button"
          flex="1"
          size="sm"
          rounded="full"
          variant={authTab === 'login' ? 'solid' : 'ghost'}
          colorPalette={authTab === 'login' ? colorPalette : 'gray'}
          onClick={() => setAuthTab('login')}
          disabled={isBusy}
        >
          {t('register.guidedFlow.finalize.tabs.login')}
        </Button>
      </HStack>

      {showSocialSso && (
        <Stack gap="2.5">
          <SocialProvidersRow onSelect={handleSocialAuth} />
          <SsoDivider />
        </Stack>
      )}

      {authTab === 'signup' ? (
        <form onSubmit={signupForm.handleSubmit(onSignupSubmit)}>
          <Stack gap="4">
            {existingEmailHint && (
              <HStack
                p="3.5"
                rounded="xl"
                bg="brand.subtle"
                color="brand.fg"
                justify="space-between"
                wrap="wrap"
                gap="2"
              >
                <Text textStyle="sm" fontWeight="medium">
                  {t('register.guidedFlow.finalize.emailExistsPrompt')}
                </Text>
                <Button
                  type="button"
                  size="xs"
                  rounded="full"
                  colorPalette="brand"
                  onClick={() => switchToLoginWithEmail(existingEmailHint)}
                >
                  {t('register.guidedFlow.finalize.switchToLoginCta')}
                </Button>
              </HStack>
            )}

            <SimpleGrid columns={{ base: 1, sm: 2 }} gap="3.5">
              <Field
                label={
                  <RequiredLabel>
                    {t('register.wizard.personalInformations.fields.firstname')}
                  </RequiredLabel>
                }
                invalid={Boolean(signupForm.formState.errors.firstname)}
                errorText={signupForm.formState.errors.firstname?.message}
              >
                <Input
                  size="md"
                  autoComplete="given-name"
                  {...signupForm.register('firstname', {
                    required: t('global:form.required', {
                      defaultValue: 'Ce champ est requis.',
                    }),
                  })}
                />
              </Field>

              <Field
                label={
                  <RequiredLabel>
                    {t('register.wizard.personalInformations.fields.lastname')}
                  </RequiredLabel>
                }
                invalid={Boolean(signupForm.formState.errors.lastname)}
                errorText={signupForm.formState.errors.lastname?.message}
              >
                <Input
                  size="md"
                  autoComplete="family-name"
                  {...signupForm.register('lastname', {
                    required: t('global:form.required', {
                      defaultValue: 'Ce champ est requis.',
                    }),
                  })}
                />
              </Field>
            </SimpleGrid>

            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.credentials.fields.email.label')}
                </RequiredLabel>
              }
              invalid={Boolean(signupForm.formState.errors.email)}
              errorText={signupForm.formState.errors.email?.message}
            >
              <Input
                type="email"
                size="md"
                autoComplete="email"
                {...signupForm.register('email', {
                  required: t('global:form.required', {
                    defaultValue: 'Ce champ est requis.',
                  }),
                })}
              />
            </Field>

            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.credentials.fields.password.label')}
                </RequiredLabel>
              }
              helperText={t(
                'register.wizard.credentials.fields.password.helperText'
              )}
              invalid={Boolean(signupForm.formState.errors.password)}
              errorText={signupForm.formState.errors.password?.message}
            >
              <PasswordInput
                size="md"
                autoComplete="new-password"
                {...signupForm.register('password', {
                  required: t('global:form.required', {
                    defaultValue: 'Ce champ est requis.',
                  }),
                  minLength: {
                    value: 8,
                    message: t(
                      'register.wizard.credentials.fields.password.helperText'
                    ),
                  },
                })}
              />
            </Field>

            <Field
              invalid={Boolean(signupForm.formState.errors.acceptTerms)}
              errorText={signupForm.formState.errors.acceptTerms?.message}
            >
              <Controller
                control={signupForm.control}
                name="acceptTerms"
                rules={{
                  validate: (value) =>
                    value === true ||
                    t(
                      'register.wizard.credentials.fields.acceptTerms.required'
                    ),
                }}
                render={({ field }) => (
                  <Checkbox
                    ref={field.ref}
                    checked={field.value === true}
                    onCheckedChange={(event) =>
                      field.onChange(event.checked === true)
                    }
                    invalid={Boolean(signupForm.formState.errors.acceptTerms)}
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

            <Flex justify="space-between" align="center" pt="2" gap="3">
              <Button
                type="button"
                variant="ghost"
                onClick={onBack}
                disabled={isBusy}
              >
                <LuArrowLeft />
                {t('global:back')}
              </Button>
              <Button
                type="submit"
                size="lg"
                rounded="full"
                colorPalette={colorPalette}
                loading={isBusy}
                loadingText={statusLabel ?? undefined}
              >
                {t('register.guidedFlow.finalize.signupCta')}
                <LuArrowRight />
              </Button>
            </Flex>
          </Stack>
        </form>
      ) : (
        <form onSubmit={loginForm.handleSubmit(onLoginSubmit)}>
          <Stack gap="4">
            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.credentials.fields.email.label')}
                </RequiredLabel>
              }
              invalid={Boolean(loginForm.formState.errors.email)}
              errorText={loginForm.formState.errors.email?.message}
            >
              <Input
                type="email"
                size="md"
                autoComplete="email"
                {...loginForm.register('email', {
                  required: t('global:form.required', {
                    defaultValue: 'Ce champ est requis.',
                  }),
                })}
              />
            </Field>

            <Field
              label={
                <RequiredLabel>
                  {t('register.wizard.credentials.fields.password.label')}
                </RequiredLabel>
              }
              invalid={Boolean(loginForm.formState.errors.password)}
              errorText={loginForm.formState.errors.password?.message}
            >
              <PasswordInput
                size="md"
                autoComplete="current-password"
                {...loginForm.register('password', {
                  required: t('global:form.required', {
                    defaultValue: 'Ce champ est requis.',
                  }),
                })}
              />
            </Field>

            <Flex justify="space-between" align="center" pt="2" gap="3">
              <Button
                type="button"
                variant="ghost"
                onClick={onBack}
                disabled={isBusy}
              >
                <LuArrowLeft />
                {t('global:back')}
              </Button>
              <Button
                type="submit"
                size="lg"
                rounded="full"
                colorPalette={colorPalette}
                loading={isBusy}
                loadingText={statusLabel ?? undefined}
              >
                {t('register.guidedFlow.finalize.loginCta')}
                <LuArrowRight />
              </Button>
            </Flex>
          </Stack>
        </form>
      )}
    </Stack>
  )
}
