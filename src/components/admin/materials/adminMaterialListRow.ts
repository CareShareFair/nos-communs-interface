import type { AdminMaterialsList_MaterialFragment } from '@/graphql/api/generated'

/**
 * A row of the materials list: the material as `adminMaterials(spec:)` serves it, admin list
 * values included (`hasPhoto`, `bookingsCount`, `lastBookedAt`). Ungrouped, or grouped by a
 * single-valued field, `rowKey` is its id. Grouped by category or network, a material is a row
 * of each of its groups: `rowKey` tells the rows apart, while selection, preview and actions use
 * `id`.
 */
export type AdminMaterialListRow = AdminMaterialsList_MaterialFragment & {
  readonly rowKey: string
  /** The group of the row, grouped by a multi-valued field; null for « Sans catégorie ». */
  readonly groupValue?: string | null
  readonly groupLabel?: string | null
}

/** Never booked: what the badge and the « Jamais réservés » shortcut call `bookingsCount eq 0`. */
export const neverBooked = (row: AdminMaterialListRow): boolean =>
  row.bookingsCount === 0

/** The slug in a material's IRI (`/materials/<slug>`): its identifier is its slug. */
export const materialSlugOfId = (id: string): string => {
  const last = id.split('/').filter(Boolean).pop() ?? ''
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}
