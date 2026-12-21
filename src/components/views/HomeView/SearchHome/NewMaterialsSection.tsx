import { Box, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Skeleton } from '@/components/ui/skeleton'
import { UserRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import {
  NEARBY_RADIUS_KM,
  newestPreviewUrl,
  newNearbyPreviewUrl,
  newNearbySearchUrl,
} from './newNearby'
import { newestSearchUrl } from './searchHome'
import { SearchHomeMaterialCard } from './SearchHomeMaterialCard'
import { SearchHomeSection } from './SearchHomeSection'
import {
  type NewMaterials,
  useNewNearbyMaterials,
} from './useNewNearbyMaterials'

/**
 * A horizontal swipe row on a phone (the cards snap and bleed into the page gutter), a grid
 * from the tablet up.
 */
const listProps = {
  as: 'ul',
  listStyleType: 'none',
  display: { base: 'flex', md: 'grid' },
  gridTemplateColumns: { md: 'repeat(auto-fill, minmax(220px, 1fr))' },
  gap: { base: 2.5, md: 3.5 },
  overflowX: { base: 'auto', md: 'visible' },
  scrollSnapType: { base: 'x mandatory', md: 'none' },
  mx: { base: -4, md: 0 },
  px: { base: 4, md: 0 },
  scrollPaddingInline: { base: 4, md: 0 },
  pb: { base: 1, md: 0 },
  css: { scrollbarWidth: 'none' },
} as const

const itemProps = {
  as: 'li',
  flex: { base: '0 0 160px', md: 'initial' },
  scrollSnapAlign: 'start',
  minW: 0,
} as const

type Props = {
  /** I have an active membership: the search API has something to search. */
  isMember: boolean
  /** `FOR_ME` or the slug of the circle searched for. */
  forWho: string
  /** Context header of the home's searches. */
  requestContextIri: string | null
}

const TITLE_KEYS: Record<NewMaterials['kind'], string> = {
  nearby: 'home.search.newMaterials.titleNearby',
  communities: 'home.search.newMaterials.title',
  latest: 'home.authenticated.latestMaterials.title',
}

/** Where a card leads: its quick preview over the search "See all" opens, or its page. */
const cardTarget = (
  { kind, origin }: NewMaterials,
  slug: string
): string | undefined => {
  if (kind === 'nearby' && origin) {
    return newNearbyPreviewUrl(origin, slug)
  }

  return kind === 'communities' ? newestPreviewUrl(slug) : undefined
}

/**
 * "New near you" (US-25): the materials published this month within 30 km of the seat of the
 * circle searched for, or of my position, as compact "New" cards opening their quick preview;
 * "See all" opens the same search. Without any known position (or nothing new nearby), the
 * latest materials of my communities, with a discreet invitation to give my address when it is
 * what is missing.
 */
export const NewMaterialsSection = ({
  isMember,
  forWho,
  requestContextIri,
}: Props) => {
  const { t } = useTranslation()
  const news = useNewNearbyMaterials({ isMember, forWho, requestContextIri })
  const { kind, origin, materials, loading, askAddress } = news

  if (!loading && materials.length === 0) {
    return null
  }

  const action =
    kind === 'nearby' && origin
      ? {
          to: newNearbySearchUrl(origin),
          label: t('home.search.seeAll'),
          ariaLabel: t('home.search.newMaterials.seeAllNearby', {
            radius: NEARBY_RADIUS_KM,
          }),
        }
      : {
          to: newestSearchUrl(),
          label: t('home.search.seeAll'),
          ariaLabel: t('home.search.newMaterials.seeAll'),
        }

  return (
    <SearchHomeSection
      id="search-home-new-materials"
      title={t(TITLE_KEYS[kind])}
      action={action}
    >
      {askAddress && (
        <Text textStyle="sm" color="fg.muted">
          {t('home.search.newMaterials.askAddress')}{' '}
          <Link
            to={UserRoutes.MyProfile}
            style={{ textDecoration: 'underline', fontWeight: 700 }}
          >
            {t('home.search.newMaterials.askAddressLink')}
          </Link>
          .
        </Text>
      )}
      <Box {...listProps} aria-busy={loading || undefined}>
        {materials.length === 0
          ? Array.from({ length: 4 }).map((_, index) => (
              <Box {...itemProps} key={index}>
                <Skeleton h={{ base: '172px', md: '204px' }} rounded="2xl" />
              </Box>
            ))
          : materials.map((material) => (
              <Box {...itemProps} key={material.id}>
                <SearchHomeMaterialCard
                  material={material}
                  to={cardTarget(news, material.slug)}
                />
              </Box>
            ))}
      </Box>
    </SearchHomeSection>
  )
}
