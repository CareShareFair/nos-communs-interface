import { litePriceText } from '@utils/priceText'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { useAuth } from '@/auth/useAuth'
import type { CircleSeat } from '@/components/molecules/Map/seats/circleSeats'
import { parseBestPriceForUser } from '@/utils/bestPriceForUser'

import {
  type AvailabilityIndex,
  NO_AVAILABILITY,
  resultCoverage,
} from '../results/availabilityBatch'
import { accessVia, countedUnits } from '../results/resultRow'
import {
  formatResultDistance,
  type SearchResultMaterial,
} from '../results/SearchResultRow'
import {
  type PinCardInfo,
  type SeatCardInfo,
  seatCardInfos,
  spreadPlaces,
} from './hoverCardData'

export type HoverCardData = {
  pins: ReadonlyMap<string, PinCardInfo>
  seats: ReadonlyMap<string, SeatCardInfo>
}

/**
 * What the hover cards of the map tell, by slug: each result told like its row (price, owner,
 * "via", availability, distance) and each seat of my communities with the results of the page
 * it holds. Built once per page of results, from what it already loaded.
 */
export const useHoverCardData = (
  materials: ReadonlyArray<SearchResultMaterial>,
  seats: ReadonlyArray<CircleSeat>,
  availability: AvailabilityIndex = NO_AVAILABILITY
): HoverCardData => {
  const { t, i18n } = useTranslation()
  const { user } = useAuth()

  return useMemo(() => {
    const pins = new Map<string, PinCardInfo>()
    for (const material of materials) {
      const price = parseBestPriceForUser(material.bestPriceForUser)
      const circle = material.mainOwnershipCircle
      const person = material.mainOwnershipUser
      const owner = [
        circle?.name ?? person?.fullname ?? null,
        circle?.city ?? person?.city ?? null,
      ]
        .filter(Boolean)
        .join(' · ')
      const viaName = accessVia(material)
      const coverage = resultCoverage(availability, material.id, t)
      const units = countedUnits(
        material.instanceManagementEnabled,
        material.instanceCount
      )
      pins.set(material.slug, {
        slug: material.slug,
        name: material.name ?? '',
        picture: material.coverImage?.contentUrl || null,
        priceLabel:
          price === undefined
            ? null
            : price === 0
              ? t('pooling.search.v2.result.free')
              : litePriceText(price, user, t),
        owner: owner || null,
        via: viaName
          ? t('pooling.search.v2.result.via', { name: viaName })
          : null,
        availableLabel: availability.active
          ? (coverage?.label ?? null)
          : units !== null
            ? t('pooling.search.v2.result.available', { count: units })
            : null,
        availableTone: coverage?.tone ?? 'success',
        distanceLabel:
          typeof material.distance === 'number'
            ? t('pooling.search.v2.result.distance', {
                distance: formatResultDistance(
                  material.distance,
                  i18n.language
                ),
              })
            : null,
        places: spreadPlaces(material.positionsJson),
      })
    }

    return { pins, seats: seatCardInfos(seats, materials) }
  }, [materials, seats, availability, t, i18n.language, user])
}
