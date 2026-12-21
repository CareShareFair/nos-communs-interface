import {
  Box,
  Card,
  Container,
  Flex,
  Link as ChakraLink,
  Stack,
} from '@chakra-ui/react'
import { useQueryState } from 'nuqs'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { readLastLoginMethod } from '@/auth/lastLoginMethod'
import { Meta } from '@/components/atoms/Meta/Meta'
import { LoginForm } from '@/components/molecules/Form/AccountManagement/Login/loginForm'
import type { SsoLoginOptionView } from '@/components/molecules/Form/AccountManagement/Login/sso/ssoProviderKind'
import { useColorModeValue } from '@/components/ui/color-mode'
import { LienAide } from '@/nosCommuns/aide/LienAide'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { LoginBrandingHeader } from './LoginBrandingHeader'

export const LoginView = () => {
  const { t } = useTranslation()
  const cardBg = useColorModeValue('white', 'gray.800')
  const [fromParam] = useQueryState('from')
  // Set once the typed address identifies a network, so the page can brand itself the way
  // /login/:networkSlug already does. Null before that, and again after "use another address".
  const [brandedOption, setBrandedOption] = useState<SsoLoginOptionView | null>(
    null
  )
  // Read once at mount: "Welcome back!" only makes sense for a browser that has actually
  // signed in before (the same signal that drives the "last used" badge). A first visit gets
  // the neutral "Sign in" title instead.
  const [lastMethod] = useState(readLastLoginMethod)

  const networkName = brandedOption?.networkName ?? brandedOption?.displayName

  // Preserve the deep-link destination when leaving for the register page.
  const registerHref = fromParam
    ? `${UserRoutes.Register}?from=${encodeURIComponent(fromParam)}`
    : UserRoutes.Register

  return (
    <Flex height="full" flex="1">
      <Meta title={t('login.meta.title')} />
      <Box
        flex="1"
        hideBelow="lg"
        bgImage={'url(/photos/pooling/9.webp)'}
        bgPos={'center'}
        bgSize={'cover'}
      />
      <Box flex="1" py={{ base: '24', md: '32' }}>
        <Container maxW="md">
          <Stack gap="8">
            <Stack gap={5}>
              <LoginBrandingHeader
                title={
                  networkName
                    ? t('login.sso.dedicated.title', { networkName })
                    : lastMethod
                      ? t('login.titleReturning')
                      : t('login.title')
                }
                subtitle={t('login.subtitle')}
                logoUrl={brandedOption?.networkLogoUrl}
                name={networkName}
              />
              <Card.Root rounded={'2xl'} bg={cardBg}>
                <Card.Body>
                  <LoginForm
                    onDiscoveredOptionChange={setBrandedOption}
                    lastMethod={lastMethod}
                  />
                </Card.Body>
              </Card.Root>

              <Flex
                textStyle="sm"
                color="fg.muted"
                justifyContent="center"
                gap={2}
              >
                {t('login.form.noAccount')}
                <ChakraLink variant="underline" asChild>
                  <Link to={registerHref}>{t('login.form.register')}</Link>
                </ChakraLink>
              </Flex>
              {/* Nos Communs (étude parcours, lot D) */}
              <LienAide />
            </Stack>
          </Stack>
        </Container>
      </Box>
    </Flex>
  )
}
