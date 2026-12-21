import { useQuery } from '@apollo/client/react'
import { Box, useBreakpointValue, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaCompass } from 'react-icons/fa'

import { PrimaryButton } from '@/components/atoms/Button'
import { H2 } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  CommunityCard_CommunityFragment,
  LatestCommunitiesDocument,
} from '@/graphql/api/generated'
import { LigneCommunautePublique } from '@/nosCommuns/liste/LigneCommunautePublique'
import { ListeLignes } from '@/nosCommuns/liste/LigneListe'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { SuggestedCommunitiesSectionSkeleton } from './HomeContentSkeletons'

interface Props {
  maxItems?: number
}

export const SuggestedCommunitiesSection = ({ maxItems = 6 }: Props) => {
  const { t } = useTranslation()
  const isMobile = useBreakpointValue({ base: true, md: false })
  const titleColor = useColorModeValue('brand.500', 'brand.300')
  const descriptionColor = useColorModeValue('gray.600', 'gray.400')
  const { data, loading, error } = useQuery(LatestCommunitiesDocument, {
    variables: {
      first: maxItems,
    },
  })

  const communities =
    data?.circles?.edges
      ?.map((edge) => edge.node)
      .filter(
        (node): node is CommunityCard_CommunityFragment =>
          node !== null && node !== undefined
      ) || []

  if (loading && !data?.circles?.edges?.length) {
    return (
      <SuggestedCommunitiesSectionSkeleton
        title={
          <EmphasisText color={titleColor}>
            {t('home.authenticated.suggestedCommunities.title')}
          </EmphasisText>
        }
        maxItems={maxItems}
        isMobile={isMobile}
      />
    )
  }

  if (error || communities.length === 0) {
    return null
  }

  return (
    <Box textAlign="center" my={{ base: 8, md: 12 }}>
      <VStack gap={6}>
        <VStack gap={2}>
          <H2 fontSize={{ base: '2xl', md: '4xl' }}>
            <EmphasisText color={titleColor}>
              {t('home.authenticated.suggestedCommunities.title')}
            </EmphasisText>
          </H2>
          <Box
            fontSize={{ base: 'sm', md: 'lg' }}
            color={descriptionColor}
            maxW="600px"
            textAlign="center"
          >
            {t('home.authenticated.suggestedCommunities.description')}
          </Box>
        </VStack>

        {/* Nos Communs (17 décembre 2026) : une ligne par communauté, sur téléphone comme
            sur PC (avant : un carrousel sur téléphone, une grille de cartes sur PC). */}
        <Box width="100%" maxW="800px" mx="auto" textAlign="start">
          <ListeLignes>
            {communities.map((community) => (
              <li key={community.id}>
                <LigneCommunautePublique communaute={community} />
              </li>
            ))}
          </ListeLignes>
        </Box>

        <PrimaryButton as={Link} link={CommunitiesRoutes.Discover}>
          <FaCompass />
          {t('home.authenticated.suggestedCommunities.cta')}
        </PrimaryButton>
      </VStack>
    </Box>
  )
}
