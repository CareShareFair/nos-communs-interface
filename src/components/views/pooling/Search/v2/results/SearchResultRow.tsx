import { Grid } from '@chakra-ui/react'
import { litePriceText } from '@utils/priceText'
import { memo, type MouseEvent, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { usePrefetchMaterial } from '@/components/molecules/Cards/MaterialCard/usePrefetchMaterial'
import { communityTypeKey } from '@/components/views/HomeView/SearchHome/searchHome'
import {
  CommunityType,
  type SearchResultRow__MaterialFragment,
} from '@/graphql/api/generated'
import { Link } from '@/routing'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'

import { pickupPlaceCount } from '../map/positions'
import { useHoverSync, useIsPointedFromMap } from '../map/useHoverSync'
import { materialLink, useMaterialLinkCriteria } from '../materialLink'
import { resultCoverage } from './availabilityBatch'
import {
  accessVia,
  countedUnits,
  isModifiedClick,
  type OpenPreview,
  resultBadge,
} from './resultRow'
import { ResultRowText } from './ResultRowText'
import { resultBadgeLabel, ResultThumbnail } from './ResultThumbnail'
import { useAvailabilityIndex } from './useAvailabilityBatch'

/**
 * A search hit as the row reads it (`SearchResultRow.graphql`): what the hit tells about the
 * material for the viewer (relation, "via" circle, photos, units), its cover image and the
 * kind of its owning community — never the per-card `images` or `instances` connections.
 */
export type SearchResultMaterial = SearchResultRow__MaterialFragment

type Props = {
  material: SearchResultMaterial
  /** Rank in the whole result set (1-based). */
  position?: number
  /** When given, a plain click opens the preview instead of the material page. */
  onOpenPreview?: OpenPreview
  /** Put forward and scrolled into view: the material a saved-search notification is about. */
  highlighted?: boolean
}

/** Distance in metres, as "0,7 km" (one decimal under 10 km). */
export const formatResultDistance = (
  metres: number,
  locale: string
): string => {
  const km = metres / 1000
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: km < 10 ? 1 : 0,
    minimumFractionDigits: 0,
  }).format(Math.max(km, 0.1))
}

/** Scrolls the highlighted row to the middle of the screen once it is on the page. */
const scrollIntoView = (element: HTMLAnchorElement | null) => {
  element?.scrollIntoView?.({ block: 'center' })
}

/**
 * A search result as a compact row: thumbnail with a relation badge (yours › co-managed › the
 * owning community's kind), name, price, owner and city, the circle whose price is shown in a
 * small "via {circle}" line when it is not the owner, availability, the number of pickup places
 * when there are several, and distance. The
 * whole row is a link to the material page (prefetched on hover/focus, like `MaterialCard`);
 * with `onOpenPreview`, a plain click or Enter opens the quick preview instead, while
 * Ctrl/Cmd+click, a middle click or "open in a new tab" still open the page. `highlighted`
 * (a saved-search notification) frames the row and scrolls to it.
 */
export const SearchResultRow = memo(function SearchResultRow({
  material,
  position,
  onOpenPreview,
  highlighted = false,
}: Props) {
  const { t, i18n } = useTranslation()
  const linkCriteria = useMaterialLinkCriteria()
  const availability = useAvailabilityIndex()
  const auth = useAuth()
  const prefetchHandlers = usePrefetchMaterial(material.slug)
  const slug = material.slug
  // Pointing at the row points at its pins; pointing at a pin frames the row.
  const hover = useHoverSync().rowHandlers(slug)
  const pointedFromMap = useIsPointedFromMap(slug)
  const handleClick = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!onOpenPreview || event.defaultPrevented || isModifiedClick(event)) {
        return
      }
      event.preventDefault()
      onOpenPreview(slug, event.currentTarget, position)
    },
    [onOpenPreview, slug, position]
  )

  const price = parseBestPriceForUser(material.bestPriceForUser)
  const priceLabel =
    price === undefined
      ? null
      : price === 0
        ? t('pooling.search.v2.result.free')
        : litePriceText(price, auth.user, t)

  const circle = material.mainOwnershipCircle
  const person = material.mainOwnershipUser
  const ownerName = circle?.name ?? person?.fullname ?? null
  const city = circle?.city ?? person?.city ?? null
  const owner = [ownerName, city].filter(Boolean).join(' · ')
  // The circle whose price is shown, whenever it is not the owner: a small line of its own,
  // never a badge over the picture, and never cut so that its whole name reads.
  const viaName = accessVia(material)
  const via = viaName
    ? t('pooling.search.v2.result.via', { name: viaName })
    : null

  const typeKey = communityTypeKey(circle?.type)
  const circleKind =
    circle?.type === CommunityType.Other && circle.customTypeLabel?.trim()
      ? circle.customTypeLabel
      : typeKey && t(typeKey)
  const relationBadge = resultBadge(material, auth.user, circleKind)
  const badgeLabel = resultBadgeLabel(relationBadge, t)

  // With dates, the availability over them (none while it loads); without, the units from the
  // search document, only when there are several to count (unknown, null, in the Postgres
  // fallback: no pill then).
  const coverage = resultCoverage(availability, material.id, t)
  const units = countedUnits(
    material.instanceManagementEnabled,
    material.instanceCount
  )
  const availableLabel = availability.active
    ? (coverage?.label ?? null)
    : units !== null
      ? t('pooling.search.v2.result.available', { count: units })
      : null
  // Units spread over several pickup places: the map has a pin at each, which must not read
  // as duplicates of the result.
  const places = useMemo(
    () => pickupPlaceCount(material.positionsJson),
    [material.positionsJson]
  )
  const placesLabel =
    places > 1
      ? t('pooling.search.v2.result.pickupPlaces', { count: places })
      : null
  const distanceLabel =
    typeof material.distance === 'number'
      ? t('pooling.search.v2.result.distance', {
          distance: formatResultDistance(material.distance, i18n.language),
        })
      : null

  // Nos Communs (miniatures) : petite version d'abord.
  const picture =
    material.coverImage?.thumbnailContentUrl ||
    material.coverImage?.contentUrl ||
    null
  const highlightLabel = highlighted
    ? t('pooling.search.v2.result.highlighted')
    : null
  // The name of the row says every text shown on it, in the order of the page (the badge over
  // the picture comes last in it, see the grid below), so that the visible text is part of the
  // name as a whole (WCAG 2.5.3, "label in name") and the material's name leads it.
  const ariaLabel = [
    material.name,
    priceLabel,
    owner,
    via,
    highlightLabel,
    availableLabel,
    placesLabel,
    distanceLabel,
    badgeLabel,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <Link
      ref={highlighted ? scrollIntoView : undefined}
      to={materialLink(material.slug, linkCriteria)}
      aria-label={ariaLabel}
      data-highlighted={highlighted || undefined}
      aria-haspopup={onOpenPreview ? 'dialog' : undefined}
      onClick={handleClick}
      onMouseEnter={() => {
        prefetchHandlers.onMouseEnter()
        hover.onMouseEnter()
      }}
      onMouseLeave={() => {
        prefetchHandlers.onMouseLeave()
        hover.onMouseLeave()
      }}
      onFocus={() => {
        prefetchHandlers.onFocus()
        hover.onFocus()
      }}
      onBlur={() => {
        prefetchHandlers.onBlur()
        hover.onBlur()
      }}
      data-pointed={pointedFromMap || undefined}
      style={{ display: 'flex', width: '100%' }}
    >
      <Grid
        as="span"
        flex="1"
        templateColumns="96px minmax(0, 1fr)"
        gap={{ base: 3, md: 3.5 }}
        p={{ base: 2.5, md: 3 }}
        bg="bg.panel"
        borderWidth="2px"
        borderColor={
          highlighted || pointedFromMap ? 'brand.solid' : 'border.muted'
        }
        boxShadow={
          highlighted || pointedFromMap
            ? '0 0 0 4px var(--chakra-colors-brand-subtle)'
            : undefined
        }
        rounded={{ base: '2xl', md: '3xl' }}
        color="fg"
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
        {/* The text first in the page, the picture first on screen (grid placement). */}
        <ResultRowText
          name={material.name}
          priceLabel={priceLabel}
          owner={owner}
          via={via}
          highlightLabel={highlightLabel}
          availableLabel={availableLabel}
          availableTone={coverage?.tone ?? 'success'}
          placesLabel={placesLabel}
          distanceLabel={distanceLabel}
        />{' '}
        <ResultThumbnail
          picture={picture}
          badge={relationBadge}
          label={badgeLabel}
        />
      </Grid>
    </Link>
  )
})
