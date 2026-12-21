import {
  axisNameCollides,
  axisTagName,
  hasAxisNameCollision,
  type UnitVariantTags,
  type VariantAxisDraft,
} from './variantsFormUtils'

/** One complete combination: a value label per axis, in axis order. */
export type VariantCombination = {
  /** Stable key, labels joined — axes may not have ids before the first save. */
  key: string
  labels: string[]
}

/** combination key → quantity in stock */
export type VariantStockDraft = Record<string, number>

export const COMBINATION_KEY_SEPARATOR = '\u001f'

export const combinationKey = (labels: string[]): string =>
  labels
    .map((label) => label.trim().toLowerCase())
    .join(COMBINATION_KEY_SEPARATOR)

/** Axes that can take part in a combination: named, with at least one value. */
export const stockableAxes = (axes: VariantAxisDraft[]): VariantAxisDraft[] =>
  axes.filter(
    (axis) =>
      axis.name.trim() !== '' &&
      axis.values.some((value) => value.label.trim() !== '')
  )

/** Cartesian product of the axes' values, in axis order. */
export function combinations(axes: VariantAxisDraft[]): VariantCombination[] {
  const usable = stockableAxes(axes)
  if (usable.length === 0) return []
  let rows: string[][] = [[]]
  for (const axis of usable) {
    const labels = axis.values
      .map((value) => value.label.trim())
      .filter(Boolean)
    rows = rows.flatMap((row) => labels.map((label) => [...row, label]))
  }
  return rows.map((labels) => ({ key: combinationKey(labels), labels }))
}

const normalizeLabel = (label: string): string => label.trim().toLowerCase()

/**
 * Current stock per combination, counted from the units' tags (axis name →
 * value label): a unit belongs to a combination when it carries one existing
 * value of every axis; partially tagged units are not counted.
 */
export function stockFromTags(
  tagsList: UnitVariantTags[],
  axes: VariantAxisDraft[]
): VariantStockDraft {
  const usable = stockableAxes(axes)
  const stock: VariantStockDraft = {}
  if (usable.length === 0) return stock
  const known = usable.map(
    (axis) => new Set(axis.values.map((value) => normalizeLabel(value.label)))
  )
  for (const tags of tagsList) {
    const labels = usable.map((axis) => tags[axisTagName(axis)]?.trim() ?? '')
    const complete = labels.every(
      (label, index) => label !== '' && known[index].has(normalizeLabel(label))
    )
    if (!complete) continue
    const key = combinationKey(labels)
    stock[key] = (stock[key] ?? 0) + 1
  }
  return stock
}

export const stockTotal = (
  stock: VariantStockDraft,
  combos: VariantCombination[]
): number => combos.reduce((sum, combo) => sum + (stock[combo.key] ?? 0), 0)

/** Keys of the combinations whose value at `position` is `label`. */
export const keysAtPosition = (
  combos: VariantCombination[],
  position: number,
  label: string
): string[] =>
  combos
    .filter((combo) => combo.labels[position] === label)
    .map((combo) => combo.key)

/**
 * updateMaterial's variantStock argument. Only the combinations present in
 * the draft are sent: an absent key means the combination does not exist,
 * `0` is an explicit zero.
 */
export function stockToInput(
  stock: VariantStockDraft,
  axes: VariantAxisDraft[]
): { values: { axis: string; value: string }[]; quantity: number }[] {
  const usable = stockableAxes(axes)
  return combinations(axes)
    .filter((combo) => Object.hasOwn(stock, combo.key))
    .map((combo) => ({
      values: combo.labels.map((label, index) => ({
        axis: usable[index].name.trim(),
        value: label,
      })),
      quantity: Math.max(0, Math.floor(stock[combo.key] ?? 0)),
    }))
}

type TaggedDraft = { variantTags?: UnitVariantTags }

/**
 * Units' tags follow axis renames made in the same form, old name → new name.
 * Renames apply at once, so names may be swapped without merging tags.
 */
export function renameAxesInTags<T extends TaggedDraft>(
  drafts: T[],
  renames: Record<string, string>
): T[] {
  const moved = Object.keys(renames).filter((old) => renames[old] !== old)
  if (moved.length === 0) return drafts
  return drafts.map((draft) => {
    const tags = draft.variantTags
    if (!tags || !moved.some((old) => Object.hasOwn(tags, old))) return draft
    const renamed: UnitVariantTags = {}
    for (const [axis, label] of Object.entries(tags)) {
      if (!Object.hasOwn(renames, axis)) renamed[axis] = label
    }
    for (const [axis, label] of Object.entries(tags)) {
      if (Object.hasOwn(renames, axis)) renamed[renames[axis]] = label
    }
    return { ...draft, variantTags: renamed }
  })
}

/** Units' tags follow an axis rename made in the same form. */
export const renameAxisInTags = <T extends TaggedDraft>(
  drafts: T[],
  oldName: string,
  newName: string
): T[] => renameAxesInTags(drafts, { [oldName]: newName })

/**
 * Moves the units' tags of every axis whose typed name no longer collides
 * from its last valid name (`tagsName`) to that name; a colliding axis keeps
 * its tags where they are, so they never merge with the other axis' tags.
 */
export function settleAxisTagNames<T extends TaggedDraft>(
  axes: VariantAxisDraft[],
  drafts: T[]
): { axes: VariantAxisDraft[]; drafts: T[] } {
  const renames: Record<string, string> = {}
  const settled = axes.map((axis, index) => {
    if (axis.tagsName === undefined) return axis
    if (axisNameCollides(axes, index, axis.name)) return axis
    renames[axis.tagsName] = axis.name
    const { tagsName: _settled, ...rest } = axis
    return rest
  })
  return { axes: settled, drafts: renameAxesInTags(drafts, renames) }
}

/** Untags the units carrying a value being removed from an axis. */
export function removeValueFromTags<T extends TaggedDraft>(
  drafts: T[],
  axisName: string,
  label: string
): T[] {
  const removed = normalizeLabel(label)
  return drafts.map((draft) => {
    const current = draft.variantTags?.[axisName]
    if (current === undefined || normalizeLabel(current) !== removed) {
      return draft
    }
    const { [axisName]: _removed, ...rest } = draft.variantTags ?? {}
    return { ...draft, variantTags: rest }
  })
}

/**
 * Drops the combinations holding `label` on the axis at `axisIndex` (index in
 * `axes`), e.g. when that value is deleted.
 */
export function stockWithoutValue(
  stock: VariantStockDraft,
  axes: VariantAxisDraft[],
  axisIndex: number,
  label: string
): VariantStockDraft {
  const axis = axes[axisIndex]
  const position = axis ? stockableAxes(axes).indexOf(axis) : -1
  if (position < 0) return stock
  const removed = normalizeLabel(label)
  return Object.fromEntries(
    Object.entries(stock).filter(
      ([key]) => key.split(COMBINATION_KEY_SEPARATOR)[position] !== removed
    )
  )
}

/**
 * Keeps only the keys of the current combinations: when an axis becomes (or
 * stops being) stockable, the keys built for the previous axes are stale.
 * Returns `stock` itself when nothing is dropped.
 */
export function pruneStock(
  stock: VariantStockDraft,
  axes: VariantAxisDraft[]
): VariantStockDraft {
  const valid = new Set(combinations(axes).map((combo) => combo.key))
  const kept = Object.entries(stock).filter(([key]) => valid.has(key))
  return kept.length === Object.keys(stock).length
    ? stock
    : Object.fromEntries(kept)
}

/**
 * Toast key of what in the variants prevents saving, or null: two axes with
 * the same name (the API refuses it), or a stock grid left empty in stock
 * mode — it would delete every free unit, and a material without variants
 * cannot go below one unit either.
 */
export function variantSaveBlockKey(
  axes: VariantAxisDraft[],
  stock: VariantStockDraft,
  { stockOnly }: { stockOnly: boolean }
): string | null {
  if (hasAxisNameCollision(axes)) {
    return 'toasts:pooling.form.variants.duplicateAxisName'
  }
  if (
    stockOnly &&
    stockableAxes(axes).length > 0 &&
    stockTotal(stock, combinations(axes)) === 0
  ) {
    return 'toasts:pooling.form.variants.emptyStock'
  }
  return null
}

/** Whether turning variants off would discard stock or unit tags. */
export const hasVariantData = (
  stock: VariantStockDraft,
  drafts: TaggedDraft[]
): boolean =>
  Object.keys(stock).length > 0 ||
  drafts.some((draft) =>
    Object.values(draft.variantTags ?? {}).some((label) => label.trim() !== '')
  )

/** The variant fields of the form, persisted across wizard steps. */
export type VariantsDraft = {
  variantAxes: VariantAxisDraft[]
  variantStock: VariantStockDraft
}

/**
 * Content of the variants (colour badges included), blind to ids and to
 * object key order: a draft whose axes were created by the last save has no
 * ids yet but holds the same variants as the server. A zero quantity equals
 * an absent combination (no unit either way).
 */
const variantsDraftSignature = ({ variantAxes, variantStock }: VariantsDraft) =>
  JSON.stringify([
    variantAxes.map((axis) => [
      axis.name,
      axis.colorsEnabled ?? false,
      axis.values.map((value) => [value.label, value.color ?? null]),
    ]),
    Object.entries(variantStock)
      .filter(([, quantity]) => quantity !== 0)
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  ])

/** Same axes, values, colours and stock, ids aside. */
export const sameVariantsDraft = (a: VariantsDraft, b: VariantsDraft) =>
  variantsDraftSignature(a) === variantsDraftSignature(b)

/**
 * What the wizard keeps in session storage across its steps: nothing when
 * the form holds the server's variants, so a step change never pins a stale
 * copy over the server's (ids included).
 */
export const variantsDraftToPersist = (
  current: VariantsDraft,
  server: VariantsDraft
): VariantsDraft | null => (sameVariantsDraft(current, server) ? null : current)

/**
 * Gives the axes and values of a draft that have no id the id of the server
 * axis or value with the same name or label, so restoring a draft never
 * recreates (and loses the tags of) what the server already has. A draft
 * saved before colours existed takes the matched server axis' badge switch
 * and values' colours it lacks.
 */
export function withServerIds(
  axes: VariantAxisDraft[],
  serverAxes: VariantAxisDraft[]
): VariantAxisDraft[] {
  const usedAxisIds = new Set(axes.map((axis) => axis.axisId).filter(Boolean))
  return axes.map((axis) => {
    const serverAxis = axis.axisId
      ? serverAxes.find((candidate) => candidate.axisId === axis.axisId)
      : serverAxes.find(
          (candidate) =>
            candidate.axisId !== undefined &&
            !usedAxisIds.has(candidate.axisId) &&
            normalizeLabel(candidate.name) === normalizeLabel(axis.name)
        )
    if (!serverAxis?.axisId) return axis
    usedAxisIds.add(serverAxis.axisId)
    const usedValueIds = new Set(
      axis.values.map((value) => value.valueId).filter(Boolean)
    )
    const values = axis.values.map((value) => {
      const match = value.valueId
        ? serverAxis.values.find(
            (candidate) => candidate.valueId === value.valueId
          )
        : serverAxis.values.find(
            (candidate) =>
              candidate.valueId !== undefined &&
              !usedValueIds.has(candidate.valueId) &&
              normalizeLabel(candidate.label) === normalizeLabel(value.label)
          )
      if (!match?.valueId) return value
      usedValueIds.add(match.valueId)
      return {
        ...value,
        valueId: match.valueId,
        ...(value.color === undefined && match.color !== undefined
          ? { color: match.color }
          : {}),
      }
    })
    return {
      ...axis,
      axisId: serverAxis.axisId,
      ...(axis.colorsEnabled === undefined &&
      serverAxis.colorsEnabled !== undefined
        ? { colorsEnabled: serverAxis.colorsEnabled }
        : {}),
      values,
    }
  })
}

/**
 * Variants the form starts from: the session draft (JSON) when it is valid
 * and differs from the server, with the server ids (and colours) it lacks;
 * the server's variants otherwise.
 */
export function restoreVariantsDraft(
  stored: string | null,
  server: VariantsDraft
): VariantsDraft {
  if (!stored) return server
  let parsed: Partial<VariantsDraft> | null
  try {
    parsed = JSON.parse(stored) as Partial<VariantsDraft> | null
  } catch {
    return server
  }
  if (
    !Array.isArray(parsed?.variantAxes) ||
    parsed.variantStock === null ||
    typeof parsed.variantStock !== 'object' ||
    Array.isArray(parsed.variantStock)
  ) {
    return server
  }
  const draft: VariantsDraft = {
    variantAxes: withServerIds(parsed.variantAxes, server.variantAxes),
    variantStock: parsed.variantStock,
  }
  return sameVariantsDraft(draft, server) ? server : draft
}

const errorMessage = (error: unknown): string => {
  if (typeof error === 'string') return error
  if (error && typeof error === 'object' && 'message' in error) {
    return String((error as { message: unknown }).message)
  }
  return ''
}

/** Whether updateMaterial failed on a `pooling.material.variant.*` code. */
export const isVariantError = (error: unknown): boolean =>
  errorMessage(error).includes('pooling.material.variant.')

/** API error code (after `pooling.material.variant.`) → toast key. */
const VARIANT_ERROR_TOASTS: Record<string, string> = {
  too_many_axes: 'tooManyAxes',
  too_many_values: 'tooManyValues',
  duplicate_axis_name: 'duplicateAxisName',
  in_use_by_bookings: 'inUseByBookings',
  stock_too_large: 'stockTooLarge',
  invalid_color: 'invalidColor',
}

/** Toast for a `pooling.material.variant.*` error returned by updateMaterial. */
export function variantErrorToastKey(error: unknown): {
  key: string
  count?: number
} {
  const message = errorMessage(error)
  const belowInUse = message.match(/stock_below_in_use(?::(\d+))?/)
  if (belowInUse) {
    return {
      key: 'toasts:pooling.form.variants.stockBelowInUse',
      ...(belowInUse[1] ? { count: Number(belowInUse[1]) } : {}),
    }
  }
  const code = Object.keys(VARIANT_ERROR_TOASTS).find((candidate) =>
    message.includes(`pooling.material.variant.${candidate}`)
  )
  return {
    key: `toasts:pooling.form.variants.${code ? VARIANT_ERROR_TOASTS[code] : 'saveError'}`,
  }
}
