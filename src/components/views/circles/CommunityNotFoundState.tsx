import { Box, HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FiLock } from 'react-icons/fi'

import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { CommunitiesRoutes, UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link, useLocation } from '@/routing'

/**
 * Nos Communs patch (11 December 2026), chantier 4: a community « invisible aux non-membres »
 * is refused by the API to whoever may not see it, and answered like a community that does not
 * exist, so that a stranger cannot tell the two apart.
 */
export const CommunityNotFoundState = () => {
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const { pathname, search } = useLocation()
  // While the session is still being read, do not tell a member to log in.
  const isVisitor = !user && !loading

  return (
    <Box py={{ base: 10, md: 16 }} px={4} maxW="xl" mx="auto">
      <EmptyState
        icon={<FiLock />}
        title={t('communities.show.notFound.title')}
        description={t(
          isVisitor
            ? 'communities.show.notFound.descriptionVisitor'
            : 'communities.show.notFound.descriptionMember'
        )}
      >
        <HStack gap={3} justify="center" flexWrap="wrap">
          {isVisitor && (
            <Button asChild colorPalette="brand">
              <Link
                to={`${UserRoutes.Login}?from=${encodeURIComponent(pathname + search)}`}
              >
                {t('communities.show.notFound.login')}
              </Link>
            </Button>
          )}
          <Button asChild variant="outline">
            <Link to={CommunitiesRoutes.Map}>
              {t('communities.show.notFound.backToMap')}
            </Link>
          </Button>
        </HStack>
      </EmptyState>
    </Box>
  )
}
