import type { VariantAxisDraft } from '@/components/molecules/Form/Pooling/Material/InstancesMaterialForm/variants/variantsFormUtils'
import {
  combinationKey,
  type VariantStockDraft,
} from '@/components/molecules/Form/Pooling/Material/InstancesMaterialForm/variants/variantStockUtils'
import type {
  VariantAxisView,
  VariantCombinationAvailability,
} from '@/components/views/pooling/show/variants/materialVariantsUtils'
import type { AvailablePeriod } from '@/domain/booking/types'
import type { ShowMaterialQuery } from '@/graphql/api/generated'

import { placeKey } from '../map/positions'

/**
 * Pure rules of the search preview (COM-285), tested on their own. They read the very
 * `showMaterial` payload of the material page, so the preview and the page cannot disagree.
 */

export type PreviewMaterial = NonNullable<ShowMaterialQuery['material']>

/** `userPricingPeriods` (a JSON string or an array) as the rows of `PriceGrid`. */
export const parsePricingPeriods = (raw: unknown): AvailablePeriod[] => {
  let periods: unknown = raw
  if (typeof raw === 'string') {
    try {
      periods = JSON.parse(raw)
    } catch {
      return []
    }
  }
  if (!Array.isArray(periods)) {
    return []
  }

  return periods.map(
    (period: {
      periodType?: string
      priceInCents?: number | null
      priceInEuros?: number | null
      enabled?: boolean
    }) => ({
      periodType: period?.periodType?.toLowerCase() || 'day',
      priceInCents: period?.priceInCents ?? null,
      priceInEuros: period?.priceInEuros ?? null,
      enabled: period?.enabled || false,
    })
  )
}

/** Units that can be lent at once: the active units with unit management, one otherwise. */
export const previewStock = (
  material: Pick<PreviewMaterial, 'instanceManagementEnabled' | 'instances'>
): number => {
  if (!material.instanceManagementEnabled) {
    return 1
  }
  const total = material.instances?.totalCount ?? 0
  if (total > 0) {
    return total
  }

  return Math.max(1, material.instances?.edges?.length ?? 0)
}

/** The material's axes as the form's matrix lays them out (`VariantMatrix`): two at most. */
export const toMatrixAxes = (axes: VariantAxisView[]): VariantAxisDraft[] =>
  axes.slice(0, 2).map((axis) => ({
    axisId: axis.id,
    name: axis.name,
    colorsEnabled: axis.colorsEnabled,
    values: axis.values.map((value) => ({
      valueId: value.id,
      label: value.label,
      color: value.color,
    })),
  }))

/**
 * Stock of each combination under the matrix's key (its labels in axis order), read from the
 * value ids rather than the API's labels so that the order of the axes cannot differ.
 */
export const variantStockByLabels = (
  axes: VariantAxisView[],
  combinations: VariantCombinationAvailability[]
): VariantStockDraft => {
  const matrixAxes = axes.slice(0, 2)
  const stock: VariantStockDraft = {}
  for (const combination of combinations) {
    const labels = matrixAxes.map(
      (axis) =>
        axis.values.find((value) => combination.valueIds.includes(value.id))
          ?.label
    )
    if (labels.every((label): label is string => label !== undefined)) {
      const key = combinationKey(labels)
      stock[key] = (stock[key] ?? 0) + combination.stock
    }
  }

  return stock
}

export type PickupPlace = {
  key: string
  /** Town (or the owner's town when the units have no address). */
  city: string
  /** Street address (communities only) or postal code. */
  detail: string | null
  /** Units kept there. */
  count: number
}

const clean = (value: string | null | undefined): string => value?.trim() ?? ''

export type PickupInstance = {
  address?: string | null
  postalCode?: string | null
  city?: string | null
  latitude?: number | null
  longitude?: number | null
  /** The point rounded to about 500 m: before a loan, the only one the API gives. */
  approximateLatitude?: number | null
  approximateLongitude?: number | null
} | null

/**
 * The spot of a unit (its cell of about 500 m), as the map's pins group them (`groupByPlace`): two places
 * of a person's units in one town stay two, as on the map and the row, though their street
 * address is not shown. Empty without a point.
 */
const spotOf = (instance: PickupInstance | undefined): string => {
  // The rounded point first, as the map pins it (the search gives rounded points too).
  const lat = instance?.approximateLatitude ?? instance?.latitude
  const lon = instance?.approximateLongitude ?? instance?.longitude
  return typeof lat === 'number' && typeof lon === 'number'
    ? placeKey({ lat, lon })
    : ''
}

/**
 * Where the units are picked up, one entry per distinct place — its town, its address and its
 * point (`spotOf`), so that the places are those the map pins and the row counts. The street
 * address is shown only for a community's material: a person's units usually sit at home, and
 * the material page does not publish that address either. Falls back to the owner's town.
 */
export const pickupPlaces = (
  material: Pick<PreviewMaterial, 'mainOwnershipCircle' | 'mainOwnershipUser'>,
  instances: ReadonlyArray<PickupInstance | undefined>
): PickupPlace[] => {
  const ownedByCircle = !!material.mainOwnershipCircle
  const places = new Map<string, PickupPlace>()
  for (const instance of instances) {
    const city = clean(instance?.city)
    if (!city) {
      continue
    }
    const postalCode = clean(instance?.postalCode)
    const address = ownedByCircle ? clean(instance?.address) : ''
    const detail = [address, postalCode].filter(Boolean).join(', ') || null
    const key = `${city}|${detail ?? ''}|${spotOf(instance)}`.toLowerCase()
    const place = places.get(key)
    if (place) {
      place.count += 1
    } else {
      places.set(key, { key, city, detail, count: 1 })
    }
  }
  if (places.size > 0) {
    return Array.from(places.values()).sort((a, b) => b.count - a.count)
  }
  const ownerCity = clean(
    material.mainOwnershipCircle?.city ?? material.mainOwnershipUser?.city
  )

  return ownerCity
    ? [{ key: 'owner', city: ownerCity, detail: null, count: 0 }]
    : []
}

type PreviewBooking = NonNullable<
  NonNullable<NonNullable<PreviewMaterial['bookings']>['edges']>[number]
>['node']

const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`

const localDay = (iso: string): Date => {
  const [year, month, day] = iso.split('T')[0].split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** Operating day used to weigh hourly bookings (9 h – 18 h, as the booking planner). */
const OPERATING_HOURS = 9

const periodWeight = (
  type: string | null | undefined,
  start: string,
  end: string
) => {
  const upper = (type ?? '').toUpperCase()
  if (upper === 'HALF_DAY') {
    return 0.5
  }
  if (upper !== 'HOUR') {
    return 1
  }
  const hour = (iso: string, fallback: number) =>
    Number.parseInt(iso.split('T')[1]?.split(':')[0] ?? String(fallback), 10)

  return Math.min(
    1,
    Math.max(1, hour(end, 18) - hour(start, 9)) / OPERATING_HOURS
  )
}

/**
 * Units still free per day (`YYYY-MM-DD`), for the read-only calendar. A simplified copy of
 * the booking planner's day map: sub-day bookings weigh their share of the day, the last day
 * of a multi-day period is the return day and stays free. Days without booking are absent
 * (fully available).
 */
export const dayAvailability = (
  bookings: ReadonlyArray<PreviewBooking | null | undefined>,
  total: number
): Map<string, { available: number; total: number }> => {
  const booked = new Map<string, number>()
  const add = (from: Date, to: Date, quantity: number) => {
    for (
      const day = new Date(from);
      day <= to;
      day.setDate(day.getDate() + 1)
    ) {
      const key = dayKey(day)
      booked.set(key, (booked.get(key) ?? 0) + quantity)
    }
  }

  for (const booking of bookings) {
    if (!booking) {
      continue
    }
    const quantity = booking.requestedQuantity ?? 1
    if (booking.periods && booking.periods.length > 0) {
      for (const period of booking.periods) {
        const from = localDay(period.startDate)
        const to = localDay(period.endDate)
        if (period.startDate.split('T')[0] !== period.endDate.split('T')[0]) {
          to.setDate(to.getDate() - 1)
        }
        add(
          from,
          to,
          quantity *
            periodWeight(period.periodType, period.startDate, period.endDate)
        )
      }
    } else if (booking.startDate && booking.endDate) {
      add(localDay(booking.startDate), localDay(booking.endDate), quantity)
    }
  }

  const availability = new Map<string, { available: number; total: number }>()
  for (const [key, count] of booked) {
    availability.set(key, { available: Math.max(0, total - count), total })
  }

  return availability
}

export type PreviewCta =
  | { kind: 'manage' }
  | { kind: 'bookCoManaged' }
  | { kind: 'bookFor'; circleName: string }
  | { kind: 'book' }
  | { kind: 'none' }

/**
 * The main action of the preview, from the material's rights *in the search's context* (the
 * "for whom" of the URL), with the material page's rules: its owner manages it, a co-owning
 * community books it as a co-manager, anyone allowed to borrow books — for the circle searched
 * for, if any. `none` when the context may not borrow it.
 */
export const previewCta = (
  material: Pick<
    PreviewMaterial,
    'userActionAvailables' | 'mainOwnership' | 'ownerships'
  >,
  {
    userIri,
    contextIri,
    forCircleName,
  }: {
    userIri: string | null | undefined
    /** Context header of the search: my IRI or the circle's. */
    contextIri: string | null
    /** Name of the circle searched for, null when searching for myself. */
    forCircleName: string | null
  }
): PreviewCta => {
  const actions: unknown[] = Array.isArray(material.userActionAvailables)
    ? material.userActionAvailables
    : []
  const isCircle = forCircleName !== null && !!contextIri
  const mainOwner = material.mainOwnership?.ownerIRI ?? null
  const owners = (material.ownerships ?? [])
    .map((ownership) => ownership?.ownerIRI)
    .filter(Boolean)

  const ownedByMe =
    !!userIri && (mainOwner === userIri || owners.includes(userIri))
  const circleIsMainOwner = isCircle && mainOwner === contextIri
  const circleIsCoOwner =
    isCircle && !circleIsMainOwner && owners.includes(contextIri)

  const canManage = isCircle ? circleIsMainOwner : ownedByMe
  if (canManage) {
    return actions.includes('edit') ? { kind: 'manage' } : { kind: 'none' }
  }
  // As on the material page, my own material is never borrowed, whatever the context.
  if (ownedByMe || !actions.includes('borrow')) {
    return { kind: 'none' }
  }
  if (circleIsCoOwner) {
    return { kind: 'bookCoManaged' }
  }

  return isCircle
    ? { kind: 'bookFor', circleName: forCircleName }
    : { kind: 'book' }
}
