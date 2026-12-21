/** The API refuses more axes (`pooling.material.variant.too_many_axes`). */
export const MAX_VARIANT_AXES = 2

/** Form shape of an axis value; the id is absent until the value is saved. */
export type VariantValueDraft = {
  valueId?: string
  label: string
  /** Badge colour as lowercase `#rrggbb`, kept while the axis' badges are off. */
  color?: string | null
}

/** Form shape of a variant axis; ids are absent until the axis is saved. */
export type VariantAxisDraft = {
  axisId?: string
  name: string
  values: VariantValueDraft[]
  /** Whether the values show as colour badges. */
  colorsEnabled?: boolean
  /**
   * Last valid name, set while the typed name collides with the other axis:
   * the units' tags stay under it until the name is free again.
   */
  tagsName?: string
}

/** Key of the axis in the units' tags (axis name → value label). */
export const axisTagName = (axis: VariantAxisDraft): string =>
  axis.tagsName ?? axis.name

const normalizeAxisName = (name: string): string => name.trim().toLowerCase()

/** Whether `name` equals another axis' name (trimmed, case-insensitive). */
export const axisNameCollides = (
  axes: VariantAxisDraft[],
  index: number,
  name: string
): boolean => {
  const normalized = normalizeAxisName(name)
  return (
    normalized !== '' &&
    axes.some(
      (axis, i) => i !== index && normalizeAxisName(axis.name) === normalized
    )
  )
}

/** Whether two axes share a name: the API refuses it. */
export const hasAxisNameCollision = (axes: VariantAxisDraft[]): boolean =>
  axes.some((axis, index) => axisNameCollides(axes, index, axis.name))

type Connection<T> =
  { edges?: ({ node?: T | null } | null)[] | null } | null | undefined

const nodes = <T>(connection: Connection<T>): T[] =>
  (connection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is T => node != null)

/** Nested GraphQL collections ignore Doctrine's OrderBy: sort client-side. */
const byPosition = <T extends { position?: number | null }>(items: T[]): T[] =>
  [...items].sort((a, b) => (a.position ?? 0) - (b.position ?? 0))

export function variantAxesToDrafts(
  connection: Connection<{
    id: string
    name: string
    position?: number | null
    colorsEnabled?: boolean | null
    values?: Connection<{
      id: string
      label: string
      position?: number | null
      color?: string | null
    }>
  }>
): VariantAxisDraft[] {
  return byPosition(nodes(connection)).map((axis) => ({
    axisId: axis.id,
    name: axis.name,
    colorsEnabled: axis.colorsEnabled ?? false,
    values: byPosition(nodes(axis.values)).map((value) => ({
      valueId: value.id,
      label: value.label,
      color: value.color ?? null,
    })),
  }))
}

/**
 * API payload of updateMaterial's variantAxes argument, in display order,
 * capped at MAX_VARIANT_AXES named axes. An axis without any value is not
 * sent: the API would keep it and the material would need a variant nobody
 * can pick.
 */
export function draftsToVariantAxesInput(drafts: VariantAxisDraft[]) {
  return drafts
    .map((axis) => ({
      ...(axis.axisId ? { id: axis.axisId } : {}),
      name: axis.name.trim(),
      // Left out when unknown (a draft saved before colours existed), so the
      // API keeps what it has.
      ...(axis.colorsEnabled !== undefined
        ? { colorsEnabled: axis.colorsEnabled }
        : {}),
      values: axis.values
        .map((value) => ({
          ...(value.valueId ? { id: value.valueId } : {}),
          label: value.label.trim(),
          // Sent even with the badges off: switching them back on restores them.
          ...(value.color !== undefined ? { color: value.color } : {}),
        }))
        .filter((value) => value.label !== ''),
    }))
    .filter((axis) => axis.name !== '' && axis.values.length > 0)
    .slice(0, MAX_VARIANT_AXES)
}

/** A unit's tags as axis name → value label. */
export type UnitVariantTags = Record<string, string>

export function unitTagsFromValues(
  connection: Connection<{ label: string; axis?: { name: string } | null }>
): UnitVariantTags {
  const tags: UnitVariantTags = {}
  for (const value of nodes(connection)) {
    if (value.axis?.name) tags[value.axis.name] = value.label
  }
  return tags
}

/** instances[].variantValues payload: pairs resolved server-side by name. */
export const unitTagsToInput = (tags: UnitVariantTags) =>
  Object.entries(tags)
    .filter(([, value]) => value !== '')
    .map(([axis, value]) => ({ axis, value }))
