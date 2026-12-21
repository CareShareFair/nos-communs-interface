import type { BookingMaterialOptionItem } from '@/components/molecules/Booking/BookingMaterialOptionsPicker'
import type { MyBookingQuery } from '@/graphql/api/generated'
import {
  accessoryInclusionTotalEuros,
  extractHHMFromIso,
} from '@/utils/accessoryInclusionPreview'
import {
  computeBookingMaterialOptionMinLineQuantity,
  computeBookingMaterialOptionQuantityCap,
} from '@/utils/bookingMaterialOptionQuantityCap'
import {
  materialOptionDisplayDescription,
  materialOptionDisplayTitle,
  materialOptionPreviewImageUrl,
} from '@/utils/materialOptionDisplay'

import { accessoryRateForPickerCard } from './accessoryRateForPickerCard'

type MaterialBooking = NonNullable<MyBookingQuery['materialBooking']>

export type BookingShowMaterialOptionsPickerBuiltState = {
  bookingOptionsItems: BookingMaterialOptionItem[]
  bookingOptionsValue: Record<string, number>
  bookingOptionsMaxById: Record<string, number>
  bookingOptionsMinById: Record<string, number>
  lineIdByMaterialOptionId: Record<string, string>
}

export function buildBookingShowMaterialOptionsPickerState(
  booking: MaterialBooking,
  requestedUnitCountForCaps: number | undefined
): BookingShowMaterialOptionsPickerBuiltState {
  const edges = booking.bookingOptions?.edges ?? []
  const materialOptionsEdges =
    (booking.material as any)?.materialOptions?.edges ?? []

  const items: BookingMaterialOptionItem[] = []
  const value: Record<string, number> = {}
  const maxByOptionId: Record<string, number> = {}
  const minByOptionId: Record<string, number> = {}
  const lineIdByMo: Record<string, string> = {}
  const unitCount = Math.max(
    1,
    requestedUnitCountForCaps ?? booking.requestedQuantity ?? 1
  )

  const processedMoIds = new Set<string>()

  // 1. Process existing booking options
  for (const edge of edges) {
    const node = edge?.node
    const mo = node?.materialOption
    if (!node || !mo?.id) {
      continue
    }

    processedMoIds.add(mo.id)

    const previewImageUrl = materialOptionPreviewImageUrl(mo)
    const accessoryRate = accessoryRateForPickerCard(
      node,
      booking.startDate,
      booking.endDate
    )
    const linkedMaterialSlug =
      mo.__typename === 'MaterialOptionAccessory'
        ? mo.linkedMaterial?.slug?.trim() || null
        : null

    const accessoryMonoSimple =
      mo.__typename === 'MaterialOptionAccessory' &&
      (mo.hasStockManagement ?? false) === false &&
      mo.optional !== false

    const accessoryInclusionDeltaEuros =
      accessoryMonoSimple && linkedMaterialSlug && accessoryRate != null
        ? accessoryInclusionTotalEuros(
            accessoryRate.euros,
            accessoryRate.periodType,
            booking.startDate,
            booking.endDate,
            extractHHMFromIso(booking.startDate),
            extractHHMFromIso(booking.endDate)
          )
        : null

    items.push({
      rowKey: node.id,
      id: mo.id,
      title: materialOptionDisplayTitle(mo),
      description: materialOptionDisplayDescription(mo),
      consumable: mo.consumable,
      hasStockManagement: mo.hasStockManagement ?? true,
      stockQuantity: mo.stockQuantity ?? null,
      optional: mo.optional,
      pricingType: node.pricingTypeSnapshot,
      flatFeeCents: node.flatFeeCentsSnapshot ?? null,
      percentOfBookingBps: node.percentOfBookingBpsSnapshot ?? null,
      previewImageUrl,
      lineTotalCents: node.lineTotalCents,
      accessoryRateEuros: accessoryRate?.euros,
      accessoryRatePeriodType: accessoryRate?.periodType,
      linkedMaterialSlug,
      accessoryInclusionDeltaEuros,
    })
    value[mo.id] = node.quantity
    const allowBeyond =
      mo.__typename === 'MaterialOptionConsumable'
        ? ((mo as { allowBookingBeyondProjectedStock?: boolean })
            .allowBookingBeyondProjectedStock ?? true)
        : undefined
    maxByOptionId[mo.id] = computeBookingMaterialOptionQuantityCap({
      maxQuantityPerBooking: mo.maxQuantityPerBooking,
      stockQuantity: mo.stockQuantity,
      requestedUnitCount: unitCount,
      hasStockManagement: mo.hasStockManagement,
      consumable: mo.consumable,
      allowBookingBeyondProjectedStock: allowBeyond,
      consumableOverlappingReserved:
        node.consumableOverlappingReservationsReservedQuantity,
    })
    minByOptionId[mo.id] = computeBookingMaterialOptionMinLineQuantity({
      minQuantityPerBooking: mo.minQuantityPerBooking,
      requestedUnitCount: unitCount,
      hasStockManagement: mo.hasStockManagement,
    })
    lineIdByMo[mo.id] = node.id
  }

  // 2. Process available material options not yet in the booking
  for (const moEdge of materialOptionsEdges) {
    const mo = moEdge?.node
    if (!mo?.id || processedMoIds.has(mo.id)) {
      continue
    }

    // Only show active and optional options (or enabled by default)
    if (
      mo.active === false ||
      (mo.optional === false && !mo.enabledByDefault)
    ) {
      continue
    }

    const previewImageUrl = materialOptionPreviewImageUrl(mo)
    const linkedMaterialSlug =
      mo.__typename === 'MaterialOptionAccessory'
        ? mo.linkedMaterial?.slug?.trim() || null
        : null

    // For accessories not yet in booking, we might not have the accessoryRate easily.
    // For now, we skip accessoryInclusionDeltaEuros or try to derive it if possible.

    items.push({
      rowKey: `new-${mo.id}`,
      id: mo.id,
      title: materialOptionDisplayTitle(mo),
      description: materialOptionDisplayDescription(mo),
      consumable: mo.consumable,
      hasStockManagement: mo.hasStockManagement ?? true,
      stockQuantity: mo.stockQuantity ?? null,
      optional: mo.optional,
      pricingType: (mo as any).pricingType ?? 'flat_fee',
      flatFeeCents: (mo as any).flatFeeCents ?? null,
      percentOfBookingBps: (mo as any).percentOfBookingBps ?? null,
      previewImageUrl,
      lineTotalCents: 0,
    })

    value[mo.id] = 0
    const allowBeyond =
      mo.__typename === 'MaterialOptionConsumable'
        ? ((mo as { allowBookingBeyondProjectedStock?: boolean })
            .allowBookingBeyondProjectedStock ?? true)
        : undefined

    maxByOptionId[mo.id] = computeBookingMaterialOptionQuantityCap({
      maxQuantityPerBooking: mo.maxQuantityPerBooking,
      stockQuantity: mo.stockQuantity,
      requestedUnitCount: unitCount,
      hasStockManagement: mo.hasStockManagement,
      consumable: mo.consumable,
      allowBookingBeyondProjectedStock: allowBeyond,
    })
    minByOptionId[mo.id] = computeBookingMaterialOptionMinLineQuantity({
      minQuantityPerBooking: mo.minQuantityPerBooking,
      requestedUnitCount: unitCount,
      hasStockManagement: mo.hasStockManagement,
    })
  }

  return {
    bookingOptionsItems: items,
    bookingOptionsValue: value,
    bookingOptionsMaxById: maxByOptionId,
    bookingOptionsMinById: minByOptionId,
    lineIdByMaterialOptionId: lineIdByMo,
  }
}
