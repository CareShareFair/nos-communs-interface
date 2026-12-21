import { Box, Flex, Image, Stack, Text } from '@chakra-ui/react'
import { litePriceText } from '@utils/priceText'
import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPackage } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { usePrefetchMaterial } from '@/components/molecules/Cards/MaterialCard/usePrefetchMaterial'
import { formatResultDistance } from '@/components/views/pooling/Search/v2/results/SearchResultRow'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'

/**
 * What the card reads of a material, a search hit or one of the `materials` collection alike:
 * the cover image, never the `images` connection (one query per card on the API, COM-283).
 */
export type SearchHomeCardMaterial = {
  id: string
  slug: string
  name?: string | null
  distance?: number | null
  bestPriceForUser?: unknown
  coverImage?: {
    contentUrl?: string | null
    thumbnailContentUrl?: string | null
  } | null
  mainOwnershipCircle?: { name?: string | null } | null
  mainOwnershipUser?: { fullname?: string | null } | null
}

type Props = {
  material: SearchHomeCardMaterial
  /** Where the card leads; the material page by default. */
  to?: string
}

/**
 * A recently added material as a compact card of the connected home: picture with a "New"
 * badge, name, owner and distance, price. The whole card is one link, to the material page or
 * to `to` (its quick preview), prefetched on hover/focus like the search results.
 */
export const SearchHomeMaterialCard = memo(function SearchHomeMaterialCard({
  material,
  to,
}: Props) {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const prefetchHandlers = usePrefetchMaterial(material.slug)

  const price = parseBestPriceForUser(material.bestPriceForUser)
  const priceLabel =
    price === undefined
      ? null
      : price === 0
        ? t('pooling.search.v2.result.free')
        : litePriceText(price, auth.user, t)

  const owner =
    material.mainOwnershipCircle?.name ??
    material.mainOwnershipUser?.fullname ??
    null
  const distance =
    typeof material.distance === 'number'
      ? t('pooling.search.v2.result.distance', {
          distance: formatResultDistance(material.distance, i18n.language),
        })
      : null
  const meta = [owner, distance].filter(Boolean).join(' · ')
  // Nos Communs (miniatures) : petite version d'abord.
  const picture =
    material.coverImage?.thumbnailContentUrl ||
    material.coverImage?.contentUrl ||
    null

  return (
    <Link
      to={to ?? generatePath(PoolingRoutes.Show, { slug: material.slug })}
      {...prefetchHandlers}
      style={{ display: 'flex', width: '100%', height: '100%' }}
    >
      <Flex
        as="span"
        direction="column"
        flex="1"
        overflow="hidden"
        bg="bg.panel"
        color="fg"
        borderWidth="2px"
        borderColor="border.muted"
        rounded={{ base: '2xl', md: '1.25rem' }}
        transition="border-color 0.15s"
        _hover={{ borderColor: 'brand.solid' }}
        css={{
          'a:focus-visible > &': {
            outline: '3px solid',
            outlineColor: 'var(--chakra-colors-brand-border)',
            outlineOffset: '2px',
            borderColor: 'brand.solid',
          },
        }}
      >
        <Box
          as="span"
          position="relative"
          display="block"
          h={{ base: '96px', md: '120px' }}
          flexShrink={0}
          bg="bg.muted"
        >
          {picture ? (
            <Image
              src={picture}
              alt=""
              boxSize="full"
              objectFit="cover"
              loading="lazy"
            />
          ) : (
            <Flex
              as="span"
              boxSize="full"
              align="center"
              justify="center"
              color="fg.subtle"
              aria-hidden
            >
              <LuPackage size={32} />
            </Flex>
          )}
          <Text
            as="span"
            position="absolute"
            top={2.5}
            insetStart={2.5}
            textStyle="2xs"
            fontWeight="bold"
            lineHeight="1.4"
            rounded="full"
            px={2}
            py={0.5}
            bg="bg.panel"
            color="fg"
            boxShadow="xs"
          >
            {t('home.search.newMaterials.badge')}
          </Text>
        </Box>
        <Stack
          as="span"
          gap={0.5}
          px={{ base: 3, md: 3.5 }}
          py={{ base: 2.5, md: 3 }}
          minW={0}
        >
          <Text
            as="span"
            fontWeight="bold"
            textStyle={{ base: 'sm', md: 'md' }}
            lineHeight="1.3"
            lineClamp={2}
          >
            {material.name}
          </Text>
          {meta && (
            <Text as="span" textStyle="xs" color="fg.muted" truncate>
              {meta}
            </Text>
          )}
          {priceLabel && (
            <Text
              as="span"
              textStyle="sm"
              fontWeight="bold"
              color="brand.fg"
              whiteSpace="nowrap"
            >
              {priceLabel}
            </Text>
          )}
        </Stack>
      </Flex>
    </Link>
  )
})
