import { useQuery } from '@apollo/client/react'
import { Box, Flex, Image, Text } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import { useMemo } from 'react'

import { useColorModeValue } from '@/components/ui/color-mode'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import {
  UnauthenticatedSearchViewDocument,
  UnauthenticatedSearchViewQuery,
} from '@/graphql/api/generated'
import { ListingBadge } from '@/nosCommuns/ListingBadge'

const MotionBox = motion.create(Box)

type MaterialSearchViewProps = {
  searchTerms: string
}

export const MaterialSearchView = ({
  searchTerms,
}: MaterialSearchViewProps) => {
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')
  const textColor = useColorModeValue('gray.600', 'gray.400')

  const { data: materialsData, loading: materialsLoading } =
    useQuery<UnauthenticatedSearchViewQuery>(
      UnauthenticatedSearchViewDocument,
      {
        variables: {
          searchTerms: searchTerms || '',
          // Nos Communs (chantier 5) : les objets « en vitrine publique », pas un simple aperçu.
          nbToFetch: 24,
        },
      }
    )

  const materialsWithImages = useMemo(
    () =>
      materialsData?.anonymousSearchMaterials?.edges
        ?.filter((edge) => Boolean(edge.node?.slug))
        .map((edge, index) => ({
          ...edge,
          animationDelay: index * 0.1,
          randomValues: {
            rotateZ: Math.random() * 45 - 22.5,
            rotateX: Math.random() * 15 - 7.5,
            y: Math.random() * 60 - 30,
            x: Math.random() * 45 - 22.5,
          },
        })) || [],
    [materialsData]
  )

  if (materialsLoading || materialsWithImages.length === 0) {
    return null
  }

  return (
    <Box mt={8} w="100%">
      <Flex justify="center" w="100%">
        <Flex wrap="wrap" gap={3} maxW="container.lg" w="100%" justify="center">
          {materialsWithImages.map((material) => {
            const imageUrl = material.node?.images?.edges?.[0]?.node?.contentUrl

            return (
              <Link
                key={material.node?.id}
                to={generatePath(PoolingRoutes.Show, {
                  slug: material.node!.slug,
                })}
              >
                <MotionBox
                  w={{ base: '140px', md: '160px', lg: '180px' }}
                  initial={{
                    opacity: 0,
                    scale: 1.2,
                    rotateZ: material.randomValues.rotateZ,
                    rotateX: material.randomValues.rotateX,
                    y: -100,
                    x: material.randomValues.x,
                  }}
                  animate={{
                    opacity: 0.9,
                    scale: 0.95,
                    rotateZ: material.randomValues.rotateZ,
                    rotateX: material.randomValues.rotateX,
                    y: material.randomValues.y,
                    x: material.randomValues.x,
                  }}
                  transition={{
                    duration: 1,
                    ease: [0.34, 1.56, 0.64, 1],
                    delay: material.animationDelay * 0.5,
                  }}
                  bg={cardBgColor}
                  rounded="md"
                  overflow="hidden"
                  boxShadow="lg"
                  position="relative"
                  style={{
                    transformStyle: 'preserve-3d',
                    perspective: '1000px',
                    backgroundColor: cardBgColor,
                  }}
                >
                  <Box
                    position="relative"
                    pb="100%"
                    style={{
                      transform: 'translateZ(10px)',
                      transformStyle: 'preserve-3d',
                      backgroundColor: cardBgColor,
                    }}
                  >
                    {imageUrl && (
                      <Image
                        position="absolute"
                        top={0}
                        left={0}
                        w="100%"
                        h="100%"
                        objectFit="cover"
                        src={imageUrl}
                        alt={material.node?.name || ''}
                        style={{
                          transform: 'translateZ(5px)',
                          backgroundColor: cardBgColor,
                        }}
                      />
                    )}
                  </Box>
                  <Box
                    p={2}
                    style={{
                      transform: 'translateZ(20px)',
                      transformStyle: 'preserve-3d',
                      backgroundColor: cardBgColor,
                    }}
                  >
                    <Text
                      fontSize="xs"
                      fontWeight="medium"
                      textAlign="center"
                      color={textColor}
                    >
                      {material.node?.name}
                    </Text>
                    <Flex justify="center" mt={1}>
                      <ListingBadge
                        listingType={material.node?.listingType}
                        indicativePriceInCents={
                          material.node?.indicativePriceInCents
                        }
                        size="sm"
                      />
                    </Flex>
                  </Box>
                </MotionBox>
              </Link>
            )
          })}
        </Flex>
      </Flex>
    </Box>
  )
}
