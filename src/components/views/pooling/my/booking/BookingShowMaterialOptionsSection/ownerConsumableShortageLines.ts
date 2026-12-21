import {
  materialOptionDisplayTitle,
  type MaterialOptionDisplayTitleInput,
} from '@/utils/materialOptionDisplay'

export type OwnerConsumableShortageLine = {
  rowKey: string
  title: string
  stock: number
  reserved: number
  lineQty: number
  restock: number
  threshold?: number | null
}

/**
 * Structural subset of a booking-option edge actually consumed here. Decoupled
 * from the full generated edge so callers (and fixtures) only need these fields.
 */
type BookingOptionEdge = {
  node?: {
    id: string
    quantity: number
    consumableProjectedStockShortage?: boolean | null
    consumableOverlappingReservationsReservedQuantity: number
    consumableRecommendedRestockQuantity?: number | null
    materialOption?:
      | (MaterialOptionDisplayTitleInput & {
          id?: string
          consumable?: boolean
          optional?: boolean
          hasStockManagement?: boolean
          allowBookingBeyondProjectedStock?: boolean
          stockQuantity?: number | null
          stockAlertThreshold?: number | null
        })
      | null
  } | null
} | null

export function buildOwnerConsumableShortageLines(
  edges: BookingOptionEdge[] | null | undefined
): OwnerConsumableShortageLine[] {
  const out: OwnerConsumableShortageLine[] = []
  for (const edge of edges ?? []) {
    const node = edge?.node
    if (!node?.consumableProjectedStockShortage || !node.materialOption) {
      continue
    }
    const stock = node.materialOption.stockQuantity
    if (stock == null) {
      continue
    }
    const restock = node.consumableRecommendedRestockQuantity
    if (restock == null || restock <= 0) {
      continue
    }
    out.push({
      rowKey: node.id,
      title: materialOptionDisplayTitle(node.materialOption),
      stock,
      reserved: node.consumableOverlappingReservationsReservedQuantity,
      lineQty: node.quantity,
      restock,
      threshold: node.materialOption.stockAlertThreshold,
    })
  }
  return out
}
