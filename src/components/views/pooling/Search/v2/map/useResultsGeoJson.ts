import { litePriceText } from '@utils/priceText'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'

import {
  type AvailabilityIndex,
  NO_AVAILABILITY,
  resultCoverage,
} from '../results/availabilityBatch'
import { countedUnits, viewerRelationOf } from '../results/resultRow'
import type { SearchResultMaterial } from '../results/SearchResultRow'
import { hitsToGeoJson, type ResultPinCollection } from './hitsToGeoJson'

/**
 * Bookable units of a hit, as its row counts them (`countedUnits`, 0 when not worth telling):
 * the search document's count (`instanceCount`) when the row's fragment selects it, else the
 * `instances` connection of the card fragment.
 */
const unitCount = (material: SearchResultMaterial): number => {
  const hit = material as {
    instanceCount?: number | null
    instances?: { totalCount?: number | null } | null
  }

  return (
    countedUnits(
      material.instanceManagementEnabled,
      hit.instanceCount ?? hit.instances?.totalCount
    ) ?? 0
  )
}

/**
 * The pins of a page of results, told like their rows: the cover picture, the name, the price
 * for the viewer (free, per day…), the bookable units — or, with dates, what is free then —
 * and the relation that marks "yours / co-managed" pins.
 * `firstRank` is the rank of the page's first result in the whole search.
 */
export const useResultsGeoJson = (
  materials: ReadonlyArray<SearchResultMaterial>,
  firstRank = 1,
  availability: AvailabilityIndex = NO_AVAILABILITY
): ResultPinCollection => {
  const { t } = useTranslation()
  const { user } = useAuth()

  return useMemo(() => {
    const priceLabel = (material: SearchResultMaterial) => {
      const price = parseBestPriceForUser(material.bestPriceForUser)
      if (price === undefined) {
        return null
      }

      return price === 0
        ? t('pooling.search.v2.result.free')
        : litePriceText(price, user, t)
    }

    return hitsToGeoJson(
      materials.map((material) => ({
        slug: material.slug,
        name: material.name ?? '',
        picture: material.coverImage?.contentUrl || null,
        positionsJson: material.positionsJson,
        available: unitCount(material),
        priceLabel: priceLabel(material),
        relation: viewerRelationOf(material, user),
        coverage: resultCoverage(availability, material.id, t),
      })),
      {
        available: (count) =>
          t('pooling.search.v2.result.available', { count }),
        unitsHere: (count) =>
          t('pooling.search.v2.map.pin.unitsHere', { count }),
        acrossPlaces: (coverage) =>
          t('pooling.search.v2.map.pin.acrossPlaces', { coverage }),
        placeOf: (index, total) =>
          t('pooling.search.v2.map.pin.placeOf', { index, total }),
        placeName: (name, index, total, details) =>
          details
            ? t('pooling.search.v2.map.pin.placeNameDetails', {
                name,
                index,
                total,
                details,
              })
            : t('pooling.search.v2.map.pin.placeName', { name, index, total }),
      },
      firstRank
    )
  }, [materials, firstRank, availability, t, user])
}
