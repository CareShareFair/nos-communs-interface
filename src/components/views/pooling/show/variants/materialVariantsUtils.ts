import { extractIdFromIri } from '@/utils/extractIdFromIri'

/** Variant axes as the listing needs them, flattened from the GraphQL connections. */
export type VariantAxisView = {
  id: string
  name: string
  /** Whether the values show their colour badge (COM-247). */
  colorsEnabled?: boolean
  values: { id: string; label: string; color?: string | null }[]
}

type Connection<T> =
  { edges?: ({ node?: T | null } | null)[] | null } | null | undefined

const nodes = <T>(connection: Connection<T>): T[] =>
  (connection?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is T => node != null)

export function toVariantAxes(
  connection: Connection<{
    id: string
    name: string
    colorsEnabled?: boolean | null
    values?: Connection<{ id: string; label: string; color?: string | null }>
  }>,
  /** Plain UUIDs of the values a borrower can pick; null keeps them all. */
  offeredValueIds?: readonly string[] | null
): VariantAxisView[] {
  const offered = offeredValueIds ? new Set(offeredValueIds) : null
  return nodes(connection)
    .map((axis) => ({
      id: axis.id,
      name: axis.name,
      colorsEnabled: axis.colorsEnabled ?? false,
      // GraphQL ids are IRIs; combinations and lines use plain UUIDs.
      values: nodes(axis.values)
        .map((value) => ({ ...value, id: extractIdFromIri(value.id) }))
        .filter((value) => !offered || offered.has(value.id)),
    }))
    .filter((axis) => axis.values.length > 0)
}

/** A value's badge colour, null when its axis does not show colours. */
export const valueBadgeColor = (
  axis: Pick<VariantAxisView, 'colorsEnabled'> | null | undefined,
  value: { color?: string | null } | null | undefined
): string | null => (axis?.colorsEnabled ? (value?.color ?? null) : null)

/** One combination a request asks for, with its quantity (COM-247). */
export type VariantLineDraft = {
  /** Sorted value ids joined with "|": the same key the API uses. */
  key: string
  valueIds: string[]
  labels: string[]
  quantity: number
}

/** One combination in stock, as materialMaterialVariantAvailability returns it. */
export type VariantCombinationAvailability = {
  key: string
  valueIds: string[]
  labels: string[]
  stock: number
  /** Free units over the period; null when no dates were given. */
  available: number | null
}

export const variantKey = (valueIds: string[]): string =>
  [...valueIds].sort().join('|')

export function parseVariantAvailability(
  combinationsJson?: string | null
): VariantCombinationAvailability[] {
  if (!combinationsJson) return []
  try {
    const parsed: unknown = JSON.parse(combinationsJson)
    if (!Array.isArray(parsed)) return []
    return parsed.flatMap((row) => {
      const { valueIds, labels, stock, available } = (row ?? {}) as Record<
        string,
        unknown
      >
      if (!Array.isArray(valueIds) || !Array.isArray(labels)) return []
      return [
        {
          key: variantKey(valueIds as string[]),
          valueIds: valueIds as string[],
          labels: labels as string[],
          stock: typeof stock === 'number' ? stock : 0,
          available: typeof available === 'number' ? available : null,
        },
      ]
    })
  } catch {
    return []
  }
}

/** estimate / createRecurring / updateRequestedQuantity `variantLines` argument. */
export const variantLinesToInput = (
  lines: VariantLineDraft[]
): { valueIds: string[]; quantity: number }[] | undefined => {
  const kept = lines.filter((line) => line.quantity > 0)
  return kept.length > 0
    ? kept.map(({ valueIds, quantity }) => ({ valueIds, quantity }))
    : undefined
}

export const variantLinesTotal = (lines: VariantLineDraft[]): number =>
  lines.reduce((sum, line) => sum + Math.max(0, line.quantity), 0)

/** Another booking holding units of a line's combination over the period (owner only). */
export type VariantConflict = {
  bookingSlug: string
  borrowerName: string
  /** Y-m-d */
  startDate: string
  /** Y-m-d */
  endDate: string
  quantity: number
  /** The owner's own unavailability, not another borrower's booking. */
  ownerUnavailability: boolean
}

/** One requested combination, as the booking page reads it (COM-247). */
export type BookingVariantLine = {
  id: string
  label: string
  quantity: number
  valueIds: string[]
  /** One label per axis, from the selection snapshot (else split from the label). */
  labels: string[]
  /** Axis names from the selection snapshot, e.g. ["Couleur", "Taille"]. */
  axisNames: string[]
  combinationKey: string
  /** Units free over the booking's period, this booking excluded; null when unknown. */
  availableForPeriod: number | null
  conflicts: VariantConflict[]
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object'

export function parseVariantConflicts(raw: unknown): VariantConflict[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((row) => {
    if (!isRecord(row)) return []
    const {
      bookingSlug,
      borrowerName,
      startDate,
      endDate,
      quantity,
      ownerUnavailability,
    } = row
    if (
      typeof startDate !== 'string' ||
      typeof endDate !== 'string' ||
      typeof quantity !== 'number'
    )
      return []
    return [
      {
        bookingSlug: typeof bookingSlug === 'string' ? bookingSlug : '',
        borrowerName: typeof borrowerName === 'string' ? borrowerName : '',
        startDate,
        endDate,
        quantity,
        ownerUnavailability: ownerUnavailability === true,
      },
    ]
  })
}

/** The API's variantLines connection, flattened. */
export function bookingVariantLines(
  connection:
    | {
        edges?:
          | ({
              node?: {
                id: string
                quantity: number
                label?: string | null
                selection?: unknown
                combinationKey?: string | null
                availableForPeriod?: number | null
                conflicts?: unknown
              } | null
            } | null)[]
          | null
      }
    | null
    | undefined
): BookingVariantLine[] {
  return (connection?.edges ?? []).flatMap((edge) => {
    const node = edge?.node
    if (!node) return []
    const rows = Array.isArray(node.selection)
      ? node.selection.filter(isRecord)
      : []
    const strings = (key: string) =>
      rows
        .map((row) => row[key])
        .filter((value): value is string => typeof value === 'string')
    const snapshotIds = strings('valueId')
    const snapshotLabels = strings('valueLabel')
    const label = node.label ?? ''
    const combinationKey = node.combinationKey ?? variantKey(snapshotIds)
    return [
      {
        id: node.id,
        label,
        quantity: node.quantity,
        valueIds:
          snapshotIds.length > 0
            ? snapshotIds
            : combinationKey.split('|').filter(Boolean),
        labels:
          snapshotLabels.length > 0
            ? snapshotLabels
            : label.split(' · ').filter(Boolean),
        axisNames: strings('axisName'),
        combinationKey,
        availableForPeriod:
          typeof node.availableForPeriod === 'number'
            ? node.availableForPeriod
            : null,
        conflicts: parseVariantConflicts(node.conflicts),
      },
    ]
  })
}

/** True when a line asks for more units than are free over the period. */
export const hasVariantConflict = (
  lines: Pick<BookingVariantLine, 'quantity' | 'availableForPeriod'>[]
): boolean =>
  lines.some(
    (line) =>
      line.availableForPeriod !== null &&
      line.quantity > line.availableForPeriod
  )

/**
 * Gallery for a composition: photos tagged with (a subset of) any chosen
 * combination first, then the general ones; other variants' photos hidden.
 */
export function filterImagesForLines<
  E extends {
    node?: {
      variantValues?: {
        edges?: ({ node?: { id: string } | null } | null)[] | null
      } | null
    } | null
  } | null,
>(edges: E[], lines: VariantLineDraft[]): E[] {
  const chosen = lines.filter((line) => line.quantity > 0)
  if (chosen.length === 0) return edges
  const sets = chosen.map((line) => new Set(line.valueIds))
  const tagged: E[] = []
  const general: E[] = []
  for (const edge of edges) {
    const values = (edge?.node?.variantValues?.edges ?? [])
      .map((v) => v?.node?.id)
      .filter((id): id is string => !!id)
      .map(extractIdFromIri)
    if (values.length === 0) general.push(edge)
    else if (sets.some((set) => values.every((id) => set.has(id))))
      tagged.push(edge)
  }
  return [...tagged, ...general]
}
