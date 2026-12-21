/**
 * MaterialContextBanner Component
 *
 * Displays material context information in a cohesive banner
 * at the top of the booking flow. Shows image, material details,
 * and owner info with connected styling.
 */

import {
  Badge,
  Box,
  Flex,
  Grid,
  GridItem,
  HStack,
  Image,
  Text,
  VStack,
} from '@chakra-ui/react'
import { formatDistance } from '@utils/formatDistance'
import {
  getMaterialThumbnailContainerProps,
  getMaterialThumbnailImageFitProps,
  isImagePlaceholderSrc,
  materialmainPicture,
  useImagePlaceholder,
  useImagePlaceholderBackdropGradient,
} from '@utils/image'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBox, LuMapPin, LuUser } from 'react-icons/lu'

import { getMainOwnerFromId } from '@/components/molecules/Cards/MaterialCard/getMainOwnerFromIRI'
import {
  isMainOwnerCircle,
  isMainOwnerUser,
} from '@/components/molecules/Cards/MaterialCard/types'
import { Avatar } from '@/components/ui/avatar'

// ============================================
// TYPES
// ============================================

interface MaterialContextBannerProps {
  material: {
    id: string
    name?: string | null
    brand?: string | null
    model?: string | null
    description?: string | null
    distance?: number | null
    preciseLocation?: string | null
    images?: {
      edges?: Array<{
        node?: {
          contentUrl?: string | null
        } | null
      } | null> | null
    } | null
    mainOwnership?: {
      ownerIRI?: string | null
    } | null
    mainOwner?: {
      firstname?: string | null
      avatar?: {
        contentUrl?: string | null
      } | null
    } | null
    mainOwnershipUser?: {
      city?: string | null
    } | null
    mainOwnershipCircle?: {
      city?: string | null
    } | null
  }
}

// ============================================
// MAIN COMPONENT
// ============================================

export const MaterialContextBanner = ({
  material,
}: MaterialContextBannerProps) => {
  const { t } = useTranslation()
  const placeholderImage = useImagePlaceholder()
  const placeholderBackdrop = useImagePlaceholderBackdropGradient()
  const [ownerInfo, setOwnerInfo] = useState<{
    name: string
    avatar?: string
    type: 'user' | 'circle'
  } | null>(null)
  const [imageFailed, setImageFailed] = useState(false)

  // Get main picture
  const mainPicture = materialmainPicture(material, placeholderImage)

  // Truncate description
  const truncatedDescription = material.description
    ? material.description.length > 120
      ? `${material.description.slice(0, 120)}...`
      : material.description
    : null

  // Get location info
  const city =
    material.mainOwnershipUser?.city || material.mainOwnershipCircle?.city
  const location = material.preciseLocation || city

  // Format distance
  const formattedDistance = material.distance
    ? formatDistance(material.distance, { precision: 1 })
    : null

  // Load owner info
  useEffect(() => {
    if (material.mainOwnership?.ownerIRI) {
      getMainOwnerFromId(material.mainOwnership.ownerIRI).then((mainOwner) => {
        if (mainOwner && isMainOwnerUser(mainOwner)) {
          setOwnerInfo({
            name: mainOwner.firstname ?? '',
            avatar: mainOwner.avatar?.contentUrl ?? undefined,
            type: 'user',
          })
        } else if (mainOwner && isMainOwnerCircle(mainOwner)) {
          setOwnerInfo({
            name: mainOwner.name ?? '',
            avatar: mainOwner.logo?.contentUrl ?? undefined,
            type: 'circle',
          })
        }
      })
    }
  }, [material.mainOwnership?.ownerIRI])

  return (
    <Grid
      templateColumns={{ base: '1fr', md: '240px 1fr auto' }}
      bg="gray.50"
      _dark={{ bg: 'gray.800' }}
      borderRadius="2xl"
      overflow="hidden"
      minH={{ base: 'auto', md: '140px' }}
    >
      {/* Image Section */}
      <GridItem position="relative">
        <Box
          h={{ base: '180px', md: '100%' }}
          w="100%"
          overflow="hidden"
          {...getMaterialThumbnailContainerProps(
            mainPicture,
            placeholderBackdrop
          )}
        >
          {imageFailed && !isImagePlaceholderSrc(mainPicture) ? (
            <Flex
              bg="gray.200"
              _dark={{ bg: 'gray.700' }}
              align="center"
              justify="center"
              h="100%"
              w="100%"
            >
              <LuBox size={48} color="gray" />
            </Flex>
          ) : (
            <Image
              src={mainPicture}
              alt={material.name ?? undefined}
              w="100%"
              h="100%"
              {...getMaterialThumbnailImageFitProps(mainPicture)}
              onError={() => setImageFailed(true)}
            />
          )}
        </Box>
      </GridItem>

      {/* Material Info Section */}
      <GridItem p={5} display="flex" alignItems="center">
        <VStack align="start" gap={3} w="100%">
          {/* Title */}
          <Text fontSize="xl" fontWeight="bold" lineClamp={1}>
            {material.name}
          </Text>

          {/* Brand & Model + Location */}
          <HStack gap={3} flexWrap="wrap">
            {material.brand && (
              <Badge colorPalette="brand" variant="subtle" size="md">
                {material.brand}
              </Badge>
            )}
            {material.model && (
              <Badge colorPalette="gray" variant="surface" size="md">
                {material.model}
              </Badge>
            )}
            {/* Location with distance */}
            {location && (
              <HStack gap={1} color="gray.500" fontSize="sm">
                <LuMapPin size={14} />
                <Text>
                  {location}
                  {formattedDistance && (
                    <Text as="span" fontWeight="medium" color="brand.fg">
                      {' '}
                      · {formattedDistance.count} {formattedDistance.unit}
                    </Text>
                  )}
                </Text>
              </HStack>
            )}
          </HStack>

          {/* Description excerpt */}
          {truncatedDescription && (
            <Text
              fontSize="sm"
              color="gray.600"
              _dark={{ color: 'gray.400' }}
              lineClamp={2}
            >
              {truncatedDescription}
            </Text>
          )}
        </VStack>
      </GridItem>

      {/* Owner Section */}
      <GridItem
        p={5}
        bg="gray.100"
        _dark={{ bg: 'gray.900' }}
        display="flex"
        alignItems="center"
        minW={{ base: 'auto', md: '200px' }}
      >
        {ownerInfo ? (
          <HStack gap={4}>
            <Avatar size="xl" name={ownerInfo.name} src={ownerInfo.avatar} />
            <VStack align="start" gap={0}>
              <Text fontSize="xs" color="gray.500" textTransform="uppercase">
                {ownerInfo.type === 'user'
                  ? t('pooling.booking.banner.owner')
                  : t('pooling.booking.banner.community')}
              </Text>
              <Text fontSize="md" fontWeight="semibold" lineClamp={1}>
                {ownerInfo.name}
              </Text>
            </VStack>
          </HStack>
        ) : (
          <HStack gap={4}>
            <Box
              w={14}
              h={14}
              borderRadius="full"
              bg="gray.200"
              _dark={{ bg: 'gray.700' }}
              display="flex"
              alignItems="center"
              justifyContent="center"
            >
              <LuUser size={28} />
            </Box>
            <Text fontSize="sm" color="gray.500">
              {t('pooling.booking.banner.loading')}
            </Text>
          </HStack>
        )}
      </GridItem>
    </Grid>
  )
}

export default MaterialContextBanner
