import {
  Box,
  Flex,
  Heading,
  Input,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { randomTrans } from '@utils/random'
import * as React from 'react'
import { SubmitHandler, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { BiReset } from 'react-icons/bi'
import { HiShieldCheck } from 'react-icons/hi'
import ReactMarkdown from 'react-markdown'
import { toast } from 'react-toastify'
import rehypeRaw from 'rehype-raw'

import { useColorModeValue } from '@/components/ui/color-mode'
import { Field } from '@/components/ui/field'
import { env } from '@/config/env'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { PrimaryButton } from '../../../../atoms/Button'

const FORGOT_PASSWORD_EMAIL_STORAGE_KEY = 'forgotPasswordLastEmail'

type ForgotPasswordFormData = {
  email: string
}

export const ForgotPasswordForm = () => {
  const { t, i18n } = useTranslation()
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<ForgotPasswordFormData>()

  const onSubmit: SubmitHandler<ForgotPasswordFormData> = async (data) => {
    try {
      const response = await fetch(`${env.API_URL}/forgot-password/`, {
        method: 'POST',
        headers: {
          'Accept-Language': i18n.language,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email: data.email }),
      })

      if (response.status !== 204) {
        throw new Error('Failed to send reset email')
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem(
          FORGOT_PASSWORD_EMAIL_STORAGE_KEY,
          data.email.trim().toLowerCase()
        )
      }

      toast.success(t('toasts:forgotPassword.success'))
    } catch (error) {
      toast.error(t('toasts:forgotPassword.error'))
    }
  }

  return (
    // Nos Communs (audit d'affichage) : fond du site, carte avec marges sur téléphone,
    // couleurs de la charte, libellé visible et lien « Revenir à la connexion ».
    <Box as="section" bg="bg.canvas" py={{ base: 6, md: 12 }} px={4}>
      <Box
        textAlign="center"
        bg={useColorModeValue('white', 'gray.800')}
        shadow="lg"
        maxW={{ base: 'xl', md: '3xl' }}
        mx="auto"
        px={{ base: '5', md: '8' }}
        py={{ base: 8, md: 12 }}
        rounded="lg"
      >
        <Box maxW="md" mx="auto">
          <Text
            color="brand.fg"
            fontWeight="bold"
            fontSize="sm"
            letterSpacing="wide"
          >
            {randomTrans(t, 'forgotPassword.niceMessage', 3)}️️
          </Text>
          <Heading mt="4" fontWeight="extrabold">
            {t('forgotPassword.title')}
          </Heading>
          <Box mt="6">
            <form onSubmit={handleSubmit(onSubmit)}>
              <Stack>
                <Field
                  id="email"
                  label={t('forgotPassword.email.label')}
                  textAlign="left"
                >
                  <Input
                    {...register('email')}
                    type="email"
                    aria-label={t('forgotPassword.email.label')}
                    title={t('forgotPassword.email.label')}
                    placeholder={randomTrans(
                      t,
                      'forgotPassword.email.placeholder',
                      2
                    )}
                    autoComplete="email"
                    required
                    pattern="^\S+@\S+$"
                  />
                </Field>
                <PrimaryButton type="submit" w="full" disabled={isSubmitting}>
                  {t('forgotPassword.button')}
                  {(isSubmitting && <Spinner />) || <BiReset />}
                </PrimaryButton>
              </Stack>
            </form>
            <Flex
              color={useColorModeValue('gray.600', 'gray.400')}
              fontSize="sm"
              mt="5"
              textAlign="left"
              alignItems="flex-start"
            >
              <Box
                aria-hidden
                as={HiShieldCheck}
                display="inline-block"
                marginEnd="2"
                fontSize="lg"
                flexShrink={0}
                color="brand.fg"
              />
              <ReactMarkdown rehypePlugins={[rehypeRaw]}>
                {t('forgotPassword.passwordManagerSuggestion')}
              </ReactMarkdown>
            </Flex>
            <Box mt="6">
              <Link to={UserRoutes.Login}>
                <Text as="span" color="brand.fg" textDecoration="underline">
                  ← Revenir à la connexion
                </Text>
              </Link>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
