import { Flex, HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink } from 'react-icons/lu'

import { H2 } from '@/components/atoms/Heading'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Button } from '@/components/ui/button'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

/**
 * Persistent community identity, rendered above the horizontal section nav and
 * kept mounted across sections. Reads the circle from `CommunityContext` (the
 * space layout already fetches it) so it costs no extra round-trip. Hosts the
 * community-level action previously inline on the dashboard: "voir la page
 * publique".
 */
export const CommunitySpaceHeader = () => {
  const { t } = useTranslation()
  const { community } = useCircle()

  if (!community) {
    return null
  }

  return (
    <Flex align="center" justify="space-between" gap="4" wrap="wrap">
      <HStack gap="3" minW={0}>
        <CircleLogo circle={community} size="lg" />
        <H2>{community.name}</H2>
      </HStack>
      <Button colorPalette="brand" size="md" asChild>
        <Link
          to={generatePath(CommunitiesRoutes.Show, { slug: community.slug })}
        >
          <HStack gap="2">
            <LuExternalLink />
            {t('communities.dashboard.actions.show')}
          </HStack>
        </Link>
      </Button>
    </Flex>
  )
}
