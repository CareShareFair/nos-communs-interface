import {
  Bleed,
  Box,
  Card,
  Center,
  Flex,
  Heading,
  HStack,
  Image,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { formatDistance } from '@utils/formatDistance'
import {
  isImagePlaceholderSrc,
  materialmainPicture,
  useImagePlaceholder,
} from '@utils/image'
import { litePriceText } from '@utils/priceText'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilePenLine, LuPause } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { FluidCard } from '@/components/atoms/Animation/FluidCard'
import { Avatar } from '@/components/ui/avatar'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Tag } from '@/components/ui/tag'
import { ListingBadge } from '@/nosCommuns/ListingBadge'
import { isGiftOrSale } from '@/nosCommuns/listingType'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'
import { normalizeMaterialStatus } from '@/utils/materialUserActions'

import { MaterialCardProps } from './types'
import { usePrefetchMaterial } from './usePrefetchMaterial'

/** Stops SelectableCard long-press navigation when using the menu (menu sits inside the card + FluidCard). */
const stopCardPressPropagation = (e: React.SyntheticEvent) => {
  e.stopPropagation()
}

// Memoized: cards make up the bulk of material grids, so skipping re-renders
// when only an unrelated ancestor state changed (search input, filters) keeps
// interactions cheap. Callers passing stable `material` references benefit;
// those passing inline props simply fall back to re-rendering as before.
export const MaterialCard = React.memo(function MaterialCard({
  material,
  disabled = false,
  previewMode = false,
  omitRouterLink = false,
  trailingAction,
  ...otherProps
}: MaterialCardProps) {
  const {
    name,
    brand,
    model,
    slug,
    status,
    mainOwnershipUser,
    mainOwnershipCircle,
    bestPriceForUser: rawBestPrice,
  } = material

  const noLink = disabled || previewMode || omitRouterLink
  const prefetchHandlers = usePrefetchMaterial(slug)

  const bestPriceForUser = React.useMemo(
    () => parseBestPriceForUser(rawBestPrice),
    [rawBestPrice]
  )
  const { t } = useTranslation()
  const auth = useAuth()
  const cardBg = useColorModeValue('white.100', 'gray.800')
  const placeholderImage = useImagePlaceholder()
  const picture = materialmainPicture(material, placeholderImage)
  const imageAreaBg = 'white'
  const avatarBg = useColorModeValue('white', 'gray.700')
  const fallbackColor = useColorModeValue('gray.800', 'gray.100')
  const statusNorm = normalizeMaterialStatus(status)
  const statusBanner: 'paused' | 'draft' | null =
    statusNorm === 'paused' ? 'paused' : statusNorm === 'draft' ? 'draft' : null
  const showFloatingTrailingAction = Boolean(trailingAction && !statusBanner)
  // Nos Communs : avatar plus petit (64 px au lieu de 90), décalé d'autant
  const imageBlockTopOffset = '186px'
  const cardBodyHeight = '230px'

  let ownerInfo
  if (mainOwnershipUser) {
    ownerInfo = {
      name: `${mainOwnershipUser.fullname}`,
      title: `${mainOwnershipUser.firstname}`,
      picture: mainOwnershipUser.avatar?.contentUrl,
      city: mainOwnershipUser.city,
    }
  }
  if (mainOwnershipCircle) {
    ownerInfo = {
      name: `${mainOwnershipCircle.name}`,
      title: `${mainOwnershipCircle.name}`,
      picture: mainOwnershipCircle.logo?.contentUrl,
      city: mainOwnershipCircle.city,
    }
  }
  let distance
  if (material.distance) {
    distance = formatDistance(material.distance, { precision: 2 })
  }

  const cardRoot = (
    <FluidCard isDisabled={disabled || previewMode}>
      <Box position="relative" w="full" maxW="330px" mx="auto">
        <Card.Root
          {...otherProps}
          cursor={disabled || previewMode ? 'default' : 'pointer'}
          role="group"
          // Nos Communs (audit d'affichage) : la photo reste dans la carte au lieu de dépasser
          // au-dessus de son bord (ça ressemblait à un décalage).
          p={4}
          maxW="330px"
          w="full"
          bg={cardBg}
          // Nos Communs : ombres plus légères (interface plus calme)
          boxShadow="md"
          zIndex={1}
          // Align with chakra card recipe root (l3); inner image block keeps lg.
          rounded="l3"
          overflow="visible"
        >
          <Card.Body
            rounded="lg"
            mt={0}
            pos="relative"
            height={cardBodyHeight}
            bg={imageAreaBg}
            p={0}
            overflow="visible"
          >
            <VStack gap={0} align="stretch" w="full" maxW="100%">
              <Box
                position="relative"
                h="230px"
                w="full"
                maxW="282px"
                mx="auto"
                overflow="hidden"
                rounded="lg"
              >
                {/* Image first so overlays (menu) painted later receive hits; otherwise Image covered the menu and Link handled clicks */}
                <Image
                  rounded="lg"
                  height="230px"
                  width={282}
                  maxW="100%"
                  src={picture}
                  // Nos Communs : l'image par défaut (carton) est montrée entière ; recadrée,
                  // on n'en voyait qu'un morceau de logo.
                  objectFit={
                    isImagePlaceholderSrc(picture) ? 'contain' : 'cover'
                  }
                  // Nos Communs (lot C2) : chargée seulement quand la carte approche de l'écran.
                  loading="lazy"
                  decoding="async"
                  bgGradient="linear(to-b, brand.400, brand.200, brand.400)"
                />
                {typeof material.instances?.totalCount === 'number' &&
                  material.instances.totalCount > 1 && (
                    <Text
                      position="absolute"
                      bottom={2}
                      right={2}
                      zIndex={2}
                      fontSize="sm"
                      fontWeight="bold"
                      lineHeight="1"
                      px={1.5}
                      py={0.5}
                      rounded="md"
                      bg="blackAlpha.700"
                      color="white"
                      pointerEvents="none"
                    >
                      ×{material.instances.totalCount}
                    </Text>
                  )}
                {/* Nos Communs : vitrine (chantier 5), don ou vente (chantier 6). */}
                {(material.showcaseView ||
                  isGiftOrSale(material.listingType)) && (
                  <HStack
                    position="absolute"
                    top={2}
                    left={2}
                    zIndex={2}
                    gap={1}
                    flexWrap="wrap"
                    pointerEvents="none"
                  >
                    {material.showcaseView && (
                      <Text
                        fontSize="xs"
                        fontWeight="bold"
                        px={2}
                        py={0.5}
                        rounded="full"
                        bg="brand.400"
                        color="black"
                      >
                        {t('pooling.showcase.badge')}
                      </Text>
                    )}
                    <ListingBadge
                      listingType={material.listingType}
                      indicativePriceInCents={material.indicativePriceInCents}
                      size="sm"
                      px={2}
                      py={0.5}
                    />
                  </HStack>
                )}
              </Box>
            </VStack>
            {ownerInfo && (
              <Box>
                <Avatar
                  boxSize="64px"
                  // Nos Communs : sans photo, pas de requête vers « undefined »
                  src={ownerInfo.picture || undefined}
                  bgColor={avatarBg}
                  title={`${ownerInfo.title}`}
                  name={`${ownerInfo.name}`}
                  pos="absolute"
                  top={imageBlockTopOffset}
                  left="50%"
                  transform="translateX(-50%)"
                  css={{
                    '& [data-part="fallback"]': {
                      fontSize: 'xl',
                      fontWeight: 'bold',
                      color: fallbackColor,
                    },
                  }}
                  _before={{
                    content: '""',
                    width: 'full',
                    height: 'full',
                    rounded: 'full',
                    transform: 'scale(1.125)',
                    bg: avatarBg,
                    position: 'absolute',
                    zIndex: -1,
                    top: 0,
                    right: 0,
                  }}
                />
              </Box>
            )}
          </Card.Body>
          <Card.Footer>
            <Stack pt={10} align="center">
              <Heading
                fontSize="lg"
                fontFamily="body"
                fontWeight={500}
                lineClamp={2}
              >
                <>
                  <Text mr={3} fontSize="xs" fontStyle="italic">
                    {brand} {model}
                  </Text>
                  {name}
                </>
              </Heading>
              <HStack gap={4} flexWrap="wrap" justify="center">
                {bestPriceForUser !== undefined &&
                  !isGiftOrSale(material.listingType) && (
                    <Tag
                      size="lg"
                      variant="solid"
                      bg={bestPriceForUser === 0 ? 'brand.solid' : 'gray.100'}
                      color={
                        bestPriceForUser === 0 ? 'brand.contrast' : 'black'
                      }
                    >
                      {litePriceText(bestPriceForUser, auth.user, t)}
                    </Tag>
                  )}
                {ownerInfo?.city && (
                  <Tag
                    size="lg"
                    variant="solid"
                    bg="bg.muted"
                    color="fg"
                    title={
                      (distance && t('global:distance', distance)) || undefined
                    }
                  >
                    {ownerInfo.city}{' '}
                  </Tag>
                )}
              </HStack>
            </Stack>
          </Card.Footer>
          {statusBanner && (
            <Bleed inline="6" blockEnd="6">
              <Box
                role="status"
                borderTopWidth="3px"
                borderTopColor={
                  statusBanner === 'paused' ? 'orange.500' : 'gray.500'
                }
                bg={statusBanner === 'paused' ? 'orange.100' : 'gray.100'}
                color={statusBanner === 'paused' ? 'gray.900' : 'gray.900'}
                roundedBottom="l3"
                position="relative"
                zIndex={2}
                px={3}
                py={2.5}
                _dark={{
                  bg: statusBanner === 'paused' ? 'orange.950' : 'gray.800',
                  borderTopColor:
                    statusBanner === 'paused' ? 'orange.400' : 'gray.500',
                  color: statusBanner === 'paused' ? 'orange.50' : 'gray.50',
                }}
              >
                <Flex align="center" justify="space-between" gap={3} w="full">
                  <HStack gap={2} minW={0} flex="1" justify="flex-start">
                    <Box flexShrink={0} lineHeight={0} aria-hidden>
                      {statusBanner === 'paused' ? (
                        <LuPause />
                      ) : (
                        <LuFilePenLine />
                      )}
                    </Box>
                    <Text fontSize="sm" fontWeight="bold" lineClamp={2}>
                      {statusBanner === 'paused'
                        ? t('pooling.my_materials.index.table.status.paused')
                        : t('pooling.my_materials.index.table.status.draft')}
                    </Text>
                  </HStack>
                  {trailingAction ? (
                    <Box
                      flexShrink={0}
                      pointerEvents="auto"
                      onMouseDown={stopCardPressPropagation}
                      onMouseUp={stopCardPressPropagation}
                      onClick={stopCardPressPropagation}
                      onPointerDown={stopCardPressPropagation}
                      onPointerUp={stopCardPressPropagation}
                      onTouchStart={stopCardPressPropagation}
                      onTouchEnd={stopCardPressPropagation}
                    >
                      {trailingAction}
                    </Box>
                  ) : null}
                </Flex>
              </Box>
            </Bleed>
          )}
        </Card.Root>
        {showFloatingTrailingAction ? (
          <Box
            position="absolute"
            zIndex={10}
            right={3}
            bottom={3}
            pointerEvents="auto"
            onMouseDown={stopCardPressPropagation}
            onMouseUp={stopCardPressPropagation}
            onClick={stopCardPressPropagation}
            onPointerDown={stopCardPressPropagation}
            onPointerUp={stopCardPressPropagation}
            onTouchStart={stopCardPressPropagation}
            onTouchEnd={stopCardPressPropagation}
          >
            {trailingAction}
          </Box>
        ) : null}
      </Box>
    </FluidCard>
  )

  if (noLink) {
    if (omitRouterLink) {
      return (
        <Box w="full" key={`materialCard${slug}`}>
          {cardRoot}
        </Box>
      )
    }
    return (
      <Box w="full" key={`materialCard${slug}`}>
        <Center py={12}>{cardRoot}</Center>
      </Box>
    )
  }

  return (
    <Center py={12} key={`materialCard${slug}`}>
      <Link
        to={generatePath(PoolingRoutes.Show, { slug })}
        title={t('pooling.index.see', { material })}
        {...prefetchHandlers}
      >
        {cardRoot}
      </Link>
    </Center>
  )
})
