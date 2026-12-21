import type { TFunction } from 'i18next'
import type { IconType } from 'react-icons'
import {
  LuBookmark,
  LuHistory,
  LuLayoutGrid,
  LuNetwork,
  LuPackage,
  LuSearch,
  LuUsers,
} from 'react-icons/lu'

import { communityTypeKey } from '@/components/views/HomeView/SearchHome/searchHome'
import { moneyFormat } from '@/utils/money'

import type { SuggestionItem } from './suggestions'

const T = 'pooling.search.v2.suggestions'

export type SuggestionDisplay = {
  Icon: IconType
  title: string
  /** Second line: what the row is and where it comes from. */
  description: string | null
  /** Right-hand side: a count, a price or a distance. */
  meta: string | null
}

/**
 * `half_day` → `halfDay`, `local_authority` → `localAuthority`: the API sends enum values,
 * the translation keys are camelCase.
 */
const camelKey = (value: string) =>
  value
    .toLowerCase()
    .replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())

/** Rental periods the API sends (`RentalPeriodType`), camelCased. */
const PERIODS = [
  'hour',
  'halfDay',
  'day',
  'weekend',
  'week',
  'month',
  'year',
] as const

const formatDistance = (km: number, locale: string) =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    Math.max(km, 0.1)
  )

const materialMeta = (
  item: Extract<SuggestionItem, { kind: 'material' }>,
  t: TFunction,
  locale: string
): string | null => {
  const { isFree, priceCents, periodType } = item.material
  if (isFree) {
    return t('pooling.search.v2.result.free')
  }
  if (priceCents === null) {
    return null
  }
  const price = moneyFormat(priceCents / 100, locale)

  const periodKey = periodType ? camelKey(periodType) : null

  return periodKey && (PERIODS as ReadonlyArray<string>).includes(periodKey)
    ? t(`${T}.pricePerPeriod`, { price, period: t(`${T}.period.${periodKey}`) })
    : price
}

/** What a row shows, in the request locale. */
export const describeSuggestion = (
  item: SuggestionItem,
  t: TFunction,
  locale: string
): SuggestionDisplay => {
  switch (item.kind) {
    case 'category': {
      const { label, path, count } = item.category

      return {
        Icon: LuLayoutGrid,
        title: label,
        description: [t(`${T}.category`), [...path, label].join(' › ')].join(
          ' · '
        ),
        meta: count === null ? null : t(`${T}.materials`, { count }),
      }
    }
    case 'material': {
      const { name, ownerLabel, distanceKm } = item.material

      return {
        Icon: LuPackage,
        title: name,
        description:
          [
            ownerLabel,
            distanceKm === null
              ? null
              : t('pooling.search.v2.result.distance', {
                  distance: formatDistance(distanceKm, locale),
                }),
          ]
            .filter(Boolean)
            .join(' · ') || null,
        meta: materialMeta(item, t, locale),
      }
    }
    case 'circle': {
      const typeKey = communityTypeKey(
        item.circle.type ? camelKey(item.circle.type) : null
      )

      return {
        Icon: LuUsers,
        title: item.circle.name,
        description: [t(`${T}.community`), typeKey ? t(typeKey) : null]
          .filter(Boolean)
          .join(' · '),
        meta: null,
      }
    }
    case 'network':
      return {
        Icon: LuNetwork,
        title: item.network.name,
        description: t(`${T}.network`),
        meta: null,
      }
    case 'recent':
      return {
        Icon: LuHistory,
        title: item.term,
        description: t(`${T}.recentHint`),
        meta: null,
      }
    case 'saved':
      return {
        Icon: LuBookmark,
        title: item.saved.name,
        description: t(`${T}.savedHint`),
        meta: null,
      }
    case 'query':
      return {
        Icon: LuSearch,
        title: t(`${T}.searchFor`, { query: item.term }),
        description: t(`${T}.searchForHint`),
        meta: null,
      }
  }
}
