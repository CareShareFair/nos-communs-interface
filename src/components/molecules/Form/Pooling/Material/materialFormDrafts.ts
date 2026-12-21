import {
  unitTagsFromValues,
  variantAxesToDrafts,
} from './InstancesMaterialForm/variants/variantsFormUtils'
import {
  stockFromTags,
  type VariantsDraft,
} from './InstancesMaterialForm/variants/variantStockUtils'
import type { MaterialInstanceDraft, MaterialInstanceStatus } from './types'

type Connection<T> =
  { edges?: ({ node?: T | null } | null)[] | null } | null | undefined

type SavedInstance = {
  id: string
  serialNumber?: string | null
  status?: string | null
  address?: string | null
  city?: string | null
  postalCode?: string | null
  country?: string | null
  countryCode?: string | null
  location?: string | null
  preciseLocation?: string | null
  latitude?: number | null
  longitude?: number | null
  bookingUsageCount?: number | null
  deletable?: boolean | null
  purchasePriceInCents?: number | null
  acquiredAt?: string | null
  maintenance?: {
    condition?: string | null
    lastTechnicalCheck?: string | null
    nextScheduledCheck?: string | null
    notes?: string | null
  } | null
  variantValues?: Connection<{
    label: string
    axis?: { name: string } | null
  }>
}

type SavedAxes = Parameters<typeof variantAxesToDrafts>[0]

/** The parts of a material the variant and unit fields of the form mirror. */
export type MaterialFormDraftsSource = {
  slug?: string | null
  variantAxes?: SavedAxes
  instances?:
    | (NonNullable<Connection<SavedInstance>> & { totalCount?: number | null })
    | null
}

const nodes = <T>(connection: Connection<T>): T[] =>
  (connection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is T => node != null)

const UNBOOKABLE_UNIT_STATUSES = ['inactive', 'maintenance']

/**
 * Units that can be booked: the stock of a stock-only material. Units left
 * inactive by a stock reduction or by turning unit management off do not
 * count (same rule as the back's MaterialUnitReduction).
 */
export function bookableUnitCount(material: {
  instances?: Connection<{ status?: string | null }>
}): number {
  return nodes(material.instances).filter(
    (node) => !UNBOOKABLE_UNIT_STATUSES.includes(node.status ?? '')
  ).length
}

function draftStatus(status?: string | null): MaterialInstanceStatus {
  const raw = (status || '').toLowerCase()
  if (raw === 'available') return 'active'
  if (raw === 'disabled' || raw === 'unavailable') return 'inactive'
  if (raw === 'active' || raw === 'maintenance' || raw === 'inactive') {
    return raw
  }
  return 'active'
}

/** Units table rows of the saved units, ids included. */
export function instanceDraftsFromMaterial(
  material: MaterialFormDraftsSource
): MaterialInstanceDraft[] {
  const slug = material.slug || ''
  return nodes(material.instances).map((node, index) => {
    const maintenance = node.maintenance
    return {
      id: node.id,
      serialNumber:
        node.serialNumber?.trim() || (slug ? `${slug}-${index + 1}` : ''),
      status: draftStatus(node.status),
      address: node.address || '',
      city: node.city || '',
      postalCode: node.postalCode || '',
      country: node.country || '',
      countryCode: node.countryCode || '',
      location: node.location || '',
      preciseLocation: node.preciseLocation || '',
      latitude: node.latitude ?? null,
      longitude: node.longitude ?? null,
      bookingUsageCount: node.bookingUsageCount || 0,
      deletable: node.deletable ?? true,
      condition: maintenance?.condition || '',
      lastTechnicalCheck: maintenance?.lastTechnicalCheck?.split('T')[0] || '',
      nextScheduledCheck: maintenance?.nextScheduledCheck?.split('T')[0] || '',
      maintenanceNotes: maintenance?.notes || '',
      purchasePrice:
        node.purchasePriceInCents != null
          ? String(node.purchasePriceInCents / 100)
          : '',
      acquiredAt: node.acquiredAt?.split('T')[0] || '',
      variantTags: unitTagsFromValues(node.variantValues),
    }
  })
}

/** Saved variant axes (with ids) and the stock counted from the units' tags. */
export function variantsFromMaterial(
  material: MaterialFormDraftsSource
): VariantsDraft {
  const variantAxes = variantAxesToDrafts(material.variantAxes)
  return {
    variantAxes,
    variantStock: stockFromTags(
      nodes(material.instances).map((node) =>
        unitTagsFromValues(node.variantValues)
      ),
      variantAxes
    ),
  }
}

/**
 * Variant and unit fields of the form as the saved material has them: the
 * form is reset with them after a save, so a second save sends the ids of
 * the axes, values and units the first one created instead of recreating
 * them (which cascade-deletes their photo and unit tags).
 */
export function savedMaterialFormDrafts(material: MaterialFormDraftsSource) {
  return {
    ...variantsFromMaterial(material),
    instancesDraft: instanceDraftsFromMaterial(material),
    stockQuantity: bookableUnitCount(material),
  }
}
