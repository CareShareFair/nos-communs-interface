import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { Box, HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FiLock } from 'react-icons/fi'

import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PoolingRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useLocation } from '@/routing'

/**
 * The API's answer to a material one may not see (403) or that does not exist (404). Network
 * and server failures are not: they keep their own message.
 */
export const isRefusedOrMissing = (error: unknown): boolean =>
  CombinedGraphQLErrors.is(error) &&
  error.errors.some((item) =>
    [401, 403, 404].includes(Number(item.extensions?.status ?? 0))
  )

/**
 * Nos Communs patch (10 December 2026): seeing a material = being able to borrow it. The API
 * refuses a material to whoever may not borrow it (MaterialVoter::VIEW), so a shared link
 * opened by someone outside its communities lands here instead of on a raw error message.
 * The same page answers for a material that no longer exists: telling the two apart would
 * tell a stranger that the material exists.
 */
export const MaterialRestrictedState = () => {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const { pathname, search } = useLocation()
  // While the session is still being read, do not tell a member to log in.
  const isVisitor = !user && !loading
  // Nos Communs (étude parcours, lot A) : une personne qui vient de s'inscrire depuis le
  // lien d'un objet n'est encore membre d'aucune communauté. On lui dit quoi faire
  // plutôt que « réservé aux membres… ou il n'existe plus ».
  const sansCommunaute =
    !!user &&
    !loading &&
    (user.circleMemberships?.edges?.filter(
      (edge) => edge?.node?.status === 'ok'
    ).length ?? 0) === 0

  return (
    <Box py={{ base: 10, md: 16 }} px={4} maxW="xl" mx="auto">
      <EmptyState
        icon={<FiLock />}
        title={t('pooling.show.restricted.title')}
        description={t(
          isVisitor
            ? 'pooling.show.restricted.descriptionVisitor'
            : sansCommunaute
              ? 'nosCommuns.objetReserve.sansCommunaute'
              : 'pooling.show.restricted.descriptionMember'
        )}
      >
        <HStack gap={3} justify="center" flexWrap="wrap">
          {isVisitor && (
            <Button asChild colorPalette="brand">
              {/* The login page returns to `?from=` once signed in. */}
              <Link
                to={`${UserRoutes.Login}?from=${encodeURIComponent(pathname + search)}`}
              >
                {t('pooling.show.restricted.login')}
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to={PoolingRoutes.Search}>
              {t('pooling.show.restricted.backToSearch')}
            </Link>
          </Button>
        </HStack>
      </EmptyState>
    </Box>
  )
}
