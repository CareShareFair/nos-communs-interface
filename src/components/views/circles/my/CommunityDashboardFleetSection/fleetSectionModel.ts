export type FleetOptionStockAlertParsed = {
  materialOptionId: string
  materialSlug: string
  materialName: string
  materialMainPictureUrl?: string | null
  optionMainPictureUrl?: string | null
  optionTitle: string
  stockQuantity: number
  stockAlertThreshold?: number | null
  belowThreshold: boolean
  projectedReservationShortage: boolean
  recommendedRestockQuantity?: number | null
}

export type FleetMaintenanceInstanceParsed = {
  materialInstanceId: string
  serialNumber?: string | null
  nextScheduledCheck: string
  isOverdue: boolean
}

export type FleetMaintenanceGroupParsed = {
  materialId: string
  materialSlug: string
  materialName: string
  materialMainPictureUrl?: string | null
  instanceManagementEnabled: boolean
  instances: FleetMaintenanceInstanceParsed[]
}

export function parseJsonArray<T>(raw: string | undefined | null): T[] {
  if (raw == null || raw === '') {
    return []
  }
  try {
    const v = JSON.parse(raw) as unknown
    return Array.isArray(v) ? (v as T[]) : []
  } catch {
    return []
  }
}
