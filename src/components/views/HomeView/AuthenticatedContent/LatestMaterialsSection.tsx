import { useQuery } from '@apollo/client/react'
import { Box, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaSearch } from 'react-icons/fa'

import { PrimaryButton } from '@/components/atoms/Button'
import { H2 } from '@/components/atoms/Heading'
import { EmphasisText } from '@/components/atoms/Text/EmphasisText'
import { HorizontalScrollMaterialList } from '@/components/molecules/Material/MaterialList/HorizontalScrollMaterialList'
import { useColorModeValue } from '@/components/ui/color-mode'
import { HomeLastMaterialsDocument } from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { LatestMaterialsSectionSkeleton } from './HomeContentSkeletons'

interface Props {
  maxItems?: number
}

export const LatestMaterialsSection = ({ maxItems = 10 }: Props) => {
  const { t } = useTranslation()
  const titleColor = useColorModeValue('brand.500', 'brand.300')
  const { data, loading, previousData } = useQuery(HomeLastMaterialsDocument, {
    variables: {
      first: maxItems,
    },
  })

  const edges =
    data?.materials?.edges ?? previousData?.materials?.edges ?? undefined
  const materials = edges?.map((edge) => edge.node!).filter(Boolean) ?? []

  if (loading && materials.length === 0) {
    return (
      <LatestMaterialsSectionSkeleton
        title={
          <EmphasisText color={titleColor}>
            {t('home.authenticated.latestMaterials.title')}
          </EmphasisText>
        }
        cardCount={Math.min(maxItems, 6)}
      />
    )
  }

  if (materials.length === 0) {
    return null
  }

  return (
    <Box textAlign="center" my={{ base: 8, md: 12 }}>
      <VStack gap={6}>
        <H2 fontSize={{ base: '2xl', md: '4xl' }}>
          <EmphasisText color={titleColor}>
            {t('home.authenticated.latestMaterials.title')}
          </EmphasisText>
        </H2>

        <Box width="100%" px={{ base: 0, md: 4 }}>
          <HorizontalScrollMaterialList materials={materials} />
        </Box>

        <PrimaryButton as={Link} link={PoolingRoutes.Search}>
          <FaSearch />
          {t('home.authenticated.latestMaterials.cta')}
        </PrimaryButton>
      </VStack>
    </Box>
  )
}
