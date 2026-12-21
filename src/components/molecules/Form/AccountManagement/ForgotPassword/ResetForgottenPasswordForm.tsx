import { Box, Heading, Spinner, Stack, Text } from '@chakra-ui/react'
import * as React from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import { PasswordInput } from '@/components/ui/password-input'
import { env } from '@/config/env'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { useNavigate } from '@/routing'

import { PrimaryButton } from '../../../../atoms/Button'

const FORGOT_PASSWORD_EMAIL_STORAGE_KEY = 'forgotPasswordLastEmail'

export type ResetForgottenPasswordFormData = {
  password: string
}

export const ResetForgottenPasswordForm = ({ token }: { token: string }) => {
  const { t, i18n } = useTranslation()
  const {
    handleSubmit,
    register,
    formState: { errors, isSubmitting },
  } = useForm<ResetForgottenPasswordFormData>()
  const navigate = useNavigate()
  const auth = useAuth()

  const onSubmit = async (values: ResetForgottenPasswordFormData) => {
    const requestOptions = {
      method: 'POST',
      headers: {
        'Accept-Language': i18n.language,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(values, null, 2),
    }

    try {
      const response = await fetch(
        `${env.API_URL}/forgot-password/${token}`,
        requestOptions
      )
      if (!response.ok) {
        throw new Error()
      }

      toast.success(t('toasts:forgotPassword.reset.success'))

      const rememberedEmail =
        typeof window !== 'undefined'
          ? localStorage.getItem(FORGOT_PASSWORD_EMAIL_STORAGE_KEY)
          : null

      if (rememberedEmail) {
        try {
          await auth.signinWithPassword(rememberedEmail, values.password)
          localStorage.removeItem(FORGOT_PASSWORD_EMAIL_STORAGE_KEY)
          navigate(UserRoutes.Login, { replace: true })
          return
        } catch {
          // Fallback to manual login if auto sign-in fails.
        }
      }

      toast.info(
        t('login.afterPasswordReset', {
          defaultValue: 'Sign in with your email and your new password.',
        })
      )
      navigate(UserRoutes.Login, { replace: true })
    } catch {
      toast.error('ouch')
    }
  }

  return (
    <Box as="section" bg={useColorModeValue('gray.100', 'gray.700')} py="12">
      <Box
        textAlign="center"
        bg={useColorModeValue('white', 'gray.800')}
        shadow="lg"
        maxW={{ base: 'xl', md: '3xl' }}
        mx="auto"
        px={{ base: '6', md: '8' }}
        py="12"
        rounded="lg"
      >
        <Box maxW="md" mx="auto">
          <Heading mt="4" fontWeight="extrabold">
            {t('forgotPassword.reset.title')}
          </Heading>
          <Text
            color={useColorModeValue('green.600', 'green.400')}
            fontWeight="bold"
            fontSize="sm"
            letterSpacing="wide"
          >
            {t('forgotPassword.reset.password.suggestion')}️️
          </Text>
          <Box mt="6">
            <form onSubmit={handleSubmit(onSubmit)}>
              <Stack>
                <Field id="email" invalid={errors.password !== undefined}>
                  <PasswordInput
                    {...register('password')}
                    aria-label={t('forgotPassword.reset.password.label')}
                    title={t('forgotPassword.reset.password.label')}
                    autoComplete="new-password"
                    required
                  />
                </Field>
                <PrimaryButton type="submit" w="full" disabled={isSubmitting}>
                  {t('global:save')}
                  {isSubmitting && <Spinner />}
                </PrimaryButton>
              </Stack>
            </form>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
