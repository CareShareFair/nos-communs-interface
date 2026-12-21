import { moneyFormat } from '@utils/money'
import type { TFunction } from 'i18next'

import { bookingOptionBreakdownDetail } from '@/domain/booking/bookingOptionBreakdown'
import {
  type BookingOptionBreakdownLine,
  type BookingPeriod,
  parseBookingPeriod,
} from '@/domain/booking/types'
import { MaterialOptionPricingType } from '@/graphql/api/generated'

/** Normalized data to rebuild option lines (estimate or booking detail). */
export type BookingOptionSnapshot = {
  id: string
  title: string
  quantity: number
  lineTotalCents: number
  pricingTypeSnapshot: MaterialOptionPricingType
  flatFeeCentsSnapshot: number | null
  percentOfBookingBpsSnapshot: number | null
  accessoryPeriods?: BookingPeriod[]
  accessoryBookingRequestedQuantity?: number
  accessoryInstanceManagementEnabled?: boolean
}

type MaterialOptionForSnapshot = {
  __typename?: string | null
  title?: string | null
  linkedMaterial?: { name?: string | null } | null
}

function optionTitleFromNode(
  materialOption?: MaterialOptionForSnapshot | null
): string | null {
  const raw = materialOption?.title?.trim()
  if (raw) {
    return raw
  }
  if (materialOption?.__typename === 'MaterialOptionAccessory') {
    const fromLinked = materialOption.linkedMaterial?.name?.trim()
    if (fromLinked) {
      return fromLinked
    }
  }
  return null
}

type BookingOptionsEdges = {
  edges?: ReadonlyArray<{
    node?: {
      id?: string | null
      quantity?: number | null
      lineTotalCents?: number | null
      pricingTypeSnapshot: MaterialOptionPricingType
      flatFeeCentsSnapshot?: number | null
      percentOfBookingBpsSnapshot?: number | null
      materialOption?: MaterialOptionForSnapshot | null
      accessoryBooking?: {
        requestedQuantity?: number | null
        material?: { instanceManagementEnabled?: boolean | null } | null
        periods?: ReadonlyArray<unknown> | null
      } | null
    } | null
  } | null> | null
} | null

export function snapshotsFromBookingOptionsConnection(
  bookingOptions: BookingOptionsEdges | undefined
): BookingOptionSnapshot[] {
  const edges = bookingOptions?.edges ?? []
  const out: BookingOptionSnapshot[] = []

  for (const edge of edges) {
    const node = edge?.node
    const title = optionTitleFromNode(node?.materialOption ?? undefined)
    if (!node?.id || !title) {
      continue
    }
    const qty = node.quantity ?? 0
    if (qty < 1) {
      continue
    }

    const ab = node.accessoryBooking
    let accessoryPeriods: BookingPeriod[] | undefined
    if (ab?.periods && Array.isArray(ab.periods)) {
      const parsed = ab.periods
        .map((p) => parseBookingPeriod(p))
        .filter((p): p is BookingPeriod => p !== null)
      accessoryPeriods = parsed.length > 0 ? parsed : undefined
    }
    const accessoryBookingRequestedQuantity = ab?.requestedQuantity ?? undefined
    const accessoryInstanceManagementEnabled =
      ab?.material?.instanceManagementEnabled ?? undefined

    out.push({
      id: node.id,
      title,
      quantity: qty,
      lineTotalCents: node.lineTotalCents ?? 0,
      pricingTypeSnapshot: node.pricingTypeSnapshot,
      flatFeeCentsSnapshot: node.flatFeeCentsSnapshot ?? null,
      percentOfBookingBpsSnapshot: node.percentOfBookingBpsSnapshot ?? null,
      accessoryPeriods,
      accessoryBookingRequestedQuantity:
        accessoryBookingRequestedQuantity ?? undefined,
      accessoryInstanceManagementEnabled:
        accessoryInstanceManagementEnabled ?? undefined,
    })
  }

  return out
}

export function bookingOptionBreakdownLinesFromSnapshots(
  snapshots: readonly BookingOptionSnapshot[],
  t: TFunction,
  language: string,
  mainPeriodCount?: number
): BookingOptionBreakdownLine[] {
  return snapshots.map((s) => {
    const rawHasAccessoryPeriods = (s.accessoryPeriods?.length ?? 0) > 0

    // For recurring bookings the accessory booking is a single full-span period.
    // Use the main period count as occurrence count instead of showing raw day quantity.
    const isRecurringAccessory =
      rawHasAccessoryPeriods &&
      s.accessoryPeriods!.length === 1 &&
      (mainPeriodCount ?? 0) > 1

    const hasAccessoryPeriods = rawHasAccessoryPeriods && !isRecurringAccessory

    let detail: string | null = null

    if (isRecurringAccessory && mainPeriodCount) {
      const unitEuros = s.lineTotalCents / (s.quantity * mainPeriodCount) / 100
      const quantityLabel = t('pooling.booking.breakdown.unit', {
        count: s.quantity,
      })
      detail = t('pooling.booking.breakdown.optionDetailFlatRecurring', {
        quantityLabel,
        occurrences: mainPeriodCount,
        unitPrice: moneyFormat(unitEuros, language),
      })
    } else if (!hasAccessoryPeriods) {
      const occurrenceCount =
        s.pricingTypeSnapshot === MaterialOptionPricingType.Flat &&
        s.flatFeeCentsSnapshot != null &&
        s.flatFeeCentsSnapshot > 0 &&
        s.quantity > 0
          ? Math.round(s.lineTotalCents / (s.quantity * s.flatFeeCentsSnapshot))
          : 1

      detail = bookingOptionBreakdownDetail(
        t,
        language,
        {
          pricingTypeSnapshot: s.pricingTypeSnapshot,
          flatFeeCentsSnapshot: s.flatFeeCentsSnapshot,
          percentOfBookingBpsSnapshot: s.percentOfBookingBpsSnapshot,
        },
        s.quantity,
        occurrenceCount
      )
    }

    return {
      id: s.id,
      title: s.title,
      quantity: s.quantity,
      lineTotalEuros: s.lineTotalCents / 100,
      detail,
      accessoryPeriods: hasAccessoryPeriods ? s.accessoryPeriods : undefined,
      accessoryBookingRequestedQuantity: s.accessoryBookingRequestedQuantity,
      accessoryInstanceManagementEnabled: s.accessoryInstanceManagementEnabled,
    }
  })
}
