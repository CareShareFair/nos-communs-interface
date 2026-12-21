import { useQuery } from '@apollo/client/react'
import {
  Box,
  Card,
  Container,
  Flex,
  Link as ChakraLink,
  Skeleton,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useQueryState } from 'nuqs'
import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBuilding } from 'react-icons/lu'

import { sanitizeReturnUrl } from '@/auth/ssoRedirect'
import { useAuth } from '@/auth/useAuth'
import { Heading } from '@/components/atoms/Heading'
import { Meta } from '@/components/atoms/Meta/Meta'
import { loginRedirectFrom } from '@/components/molecules/Form/AccountManagement/Login/loginRedirect'
import { NetworkSsoProviderPanel } from '@/components/molecules/Form/AccountManagement/Login/sso/NetworkSsoProviderPanel'
import { useVisibleSsoLoginOption } from '@/components/molecules/Form/AccountManagement/Login/sso/useVisibleSsoLoginOption'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { NetworkPublicSsoInfoDocument } from '@/graphql/api/generated'
import { PoolingRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useNavigate, useParams } from '@/routing'

/**
 * Dedicated per-network SSO sign-in page (`/login/:networkSlug`): makes it
 * explicit that the user is about to authenticate through their network's own
 * identity provider, instead of burying the SSO button inside the generic
 * login form. The classic email/password page stays one link away.
 */
export const NetworkSsoLoginView = () => {
  const { t } = useTranslation()
  const { networkSlug } = useParams<{ networkSlug: string }>()
  const auth = useAuth()
  const navigate = useNavigate()
  const [fromParam] = useQueryState('from')
  const cardBg = useColorModeValue('white', 'gray.800')
  const avatarBorder = useColorModeValue('#eee', '#444')

  // Already signed in: this page is a sign-in method, mirror the classic login
  // page and move along to the app (honoring a sanitized `?from=`).
  useEffect(() => {
    if (auth.user && auth.token) {
      navigate(
        sanitizeReturnUrl(loginRedirectFrom(fromParam)) ?? PoolingRoutes.Search,
        { replace: true }
      )
    }
  }, [auth.user, auth.token, fromParam, navigate])

  const { data, loading } = useQuery(NetworkPublicSsoInfoDocument, {
    variables: { slug: networkSlug ?? '' },
    // Don't fetch for an already-signed-in visitor: the effect above is about
    // to redirect them away, so the (uncacheable) round-trip would be wasted.
    skip: !networkSlug || Boolean(auth.user && auth.token),
    errorPolicy: 'all',
    // Same rationale as the email discovery: never let the persisted Apollo
    // cache serve a stale discovery result without a network round-trip.
    fetchPolicy: 'network-only',
  })

  const raw = data?.byNetworkSlugSsoLoginOption
  // Same gate as the generic login screen: while the flag is off, a collectivité's ProConnect
  // page falls back to the "no SSO configured" state rather than exposing the integration.
  const option = useVisibleSsoLoginOption(
    raw?.idpAlias && raw.displayName
      ? {
          idpAlias: raw.idpAlias,
          displayName: raw.displayName,
          kind: raw.kind,
          networkName: raw.networkName,
          networkSlug: raw.networkSlug,
          networkLogoUrl: raw.networkLogoUrl,
        }
      : null
  )

  // Preserve the deep-link destination when leaving for the classic login page.
  const loginHref = fromParam
    ? `${UserRoutes.Login}?from=${encodeURIComponent(fromParam)}`
    : UserRoutes.Login

  const handleSignin = () => {
    if (!option?.idpAlias) {
      return
    }
    void auth.signinWithProvider(option.idpAlias, {
      returnUrl: loginRedirectFrom(fromParam),
    })
  }

  return (
    <Flex height="full" flex="1">
      <Meta title={t('login.sso.dedicated.metaTitle')} />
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
            {loading ? (
              <Stack gap="4">
                <Skeleton height="10" />
                <Skeleton height="32" rounded="2xl" />
              </Stack>
            ) : option?.idpAlias && option.displayName ? (
              <>
                <Stack gap={{ base: '2', md: '3' }} textAlign="center">
                  <Flex justifyContent="center">
                    {/* Network logo when the network has one; falls back to the
                        generic organization glyph (same visual language as
                        NetworkLogo, which needs a GraphQL fragment this public
                        DTO doesn't carry). */}
                    <Avatar
                      src={option.networkLogoUrl ?? undefined}
                      icon={<LuBuilding size={32} aria-hidden />}
                      name={option.networkName ?? option.displayName}
                      size="2xl"
                      border={`1px solid ${avatarBorder}`}
                      boxShadow="lg"
                      bg={cardBg}
                    />
                  </Flex>
                  <Heading size={{ base: '2xl', md: '3xl' }}>
                    {t('login.sso.dedicated.title', {
                      networkName: option.networkName ?? option.displayName,
                    })}
                  </Heading>
                  <Text color="fg.muted">
                    {t('login.sso.dedicated.intro', {
                      networkName: option.networkName ?? option.displayName,
                    })}
                  </Text>
                </Stack>
                <Card.Root rounded="2xl" bg={cardBg}>
                  <Card.Body>
                    <Stack gap="4">
                      {/* Shared with the generic login card, so a collectivité gets the exact
                          same official ProConnect button on both entry points. */}
                      <NetworkSsoProviderPanel
                        option={option}
                        onClick={handleSignin}
                      />
                      <Text textStyle="sm" color="fg.muted" textAlign="center">
                        {t('login.sso.dedicated.redirectNotice')}
                      </Text>
                    </Stack>
                  </Card.Body>
                </Card.Root>
                <Flex textStyle="sm" color="fg.muted" justifyContent="center">
                  <ChakraLink variant="underline" asChild>
                    <Link to={loginHref}>
                      {t('login.sso.dedicated.otherMethods')}
                    </Link>
                  </ChakraLink>
                </Flex>
              </>
            ) : (
              <>
                <Stack gap={{ base: '2', md: '3' }} textAlign="center">
                  <Heading size={{ base: '2xl', md: '3xl' }}>
                    {t('login.sso.dedicated.unavailableTitle')}
                  </Heading>
                  <Text color="fg.muted">
                    {t('login.sso.networkUnavailable')}
                  </Text>
                </Stack>
                <Flex textStyle="sm" color="fg.muted" justifyContent="center">
                  <ChakraLink variant="underline" asChild>
                    <Link to={loginHref}>
                      {t('login.sso.dedicated.backToLogin')}
                    </Link>
                  </ChakraLink>
                </Flex>
              </>
            )}
          </Stack>
        </Container>
      </Box>
    </Flex>
  )
}
