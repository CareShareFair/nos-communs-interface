import { useFormContext, useWatch } from 'react-hook-form'

import { flushPendingWrites } from '../../pendingFormWrites'
import type { EditMaterialFormFormValues } from '../../types'
import { suggestColor, withSuggestedColors } from './variantColorUtils'
import {
  axisTagName,
  MAX_VARIANT_AXES,
  type VariantAxisDraft,
} from './variantsFormUtils'
import {
  hasVariantData,
  pruneStock,
  removeValueFromTags,
  settleAxisTagNames,
  stockWithoutValue,
} from './variantStockUtils'

/** Same limits as the API. */
export const MAX_AXIS_NAME_LENGTH = 80
export const MAX_VALUE_LENGTH = 80
export const MAX_VALUES_PER_AXIS = 50

const DIRTY = { shouldDirty: true } as const

const emptyAxis = (): VariantAxisDraft => ({ name: '', values: [] })

/**
 * Every form write on the variant axes, keeping the units' tags and the stock
 * per combination consistent with them. Reads go through getValues so that
 * several writes in the same event see each other.
 */
export function useVariantAxes() {
  const { control, getValues, setValue } =
    useFormContext<EditMaterialFormFormValues>()

  const axes = useWatch({ control, name: 'variantAxes' }) ?? []

  const currentAxes = () => getValues('variantAxes') ?? []
  const currentStock = () => {
    // The stock grid may hold back its last clicks.
    flushPendingWrites(control)
    return getValues('variantStock') ?? {}
  }
  const currentDrafts = () => getValues('instancesDraft') ?? []

  const setAxes = (next: VariantAxisDraft[]) =>
    setValue('variantAxes', next, DIRTY)

  /**
   * Drops the stock keys the current axes no longer produce, e.g. the 1-part
   * keys once a second axis gains its first value. Renames keep the keys
   * (they are label-based), so they skip it.
   */
  const pruneStaleStock = () => {
    const stock = currentStock()
    const pruned = pruneStock(stock, currentAxes())
    if (pruned !== stock) setValue('variantStock', pruned, DIRTY)
  }

  /** Only rewrites the units when a tag actually changed. */
  const setDrafts = (
    next: NonNullable<EditMaterialFormFormValues['instancesDraft']>
  ) => {
    const previous = currentDrafts()
    if (next.some((draft, index) => draft !== previous[index])) {
      setValue('instancesDraft', next, DIRTY)
    }
  }

  const enable = () => {
    if (currentAxes().length === 0) setAxes([emptyAxis()])
  }

  const disable = () => {
    setAxes([])
    setValue('variantStock', {}, DIRTY)
    setDrafts(
      currentDrafts().map((draft) =>
        draft.variantTags && Object.keys(draft.variantTags).length > 0
          ? { ...draft, variantTags: {} }
          : draft
      )
    )
  }

  const addSecondAxis = () => {
    const current = currentAxes()
    if (current.length >= MAX_VARIANT_AXES) return
    setAxes([...current, emptyAxis()])
    pruneStaleStock()
  }

  /** Writes the axes, the units' tags following the names free again. */
  const setAxesAndTags = (
    next: VariantAxisDraft[],
    drafts: NonNullable<EditMaterialFormFormValues['instancesDraft']>
  ) => {
    const settled = settleAxisTagNames(next, drafts)
    setAxes(settled.axes)
    setDrafts(settled.drafts)
  }

  const removeAxis = (index: number) => {
    const current = currentAxes()
    const axis = current[index]
    if (!axis) return
    const tagName = axisTagName(axis)
    // Combination keys are positional: they no longer match any axis.
    setValue('variantStock', {}, DIRTY)
    setAxesAndTags(
      current.filter((_, i) => i !== index),
      currentDrafts().map((draft) => {
        if (!draft.variantTags || !Object.hasOwn(draft.variantTags, tagName))
          return draft
        const { [tagName]: _removed, ...rest } = draft.variantTags
        return { ...draft, variantTags: rest }
      })
    )
  }

  /**
   * A name equal to the other axis' is kept in the field (shown as an error)
   * but the units' tags stay under the last valid name until it is free.
   */
  const renameAxis = (index: number, name: string) => {
    const current = currentAxes()
    const axis = current[index]
    if (!axis || axis.name === name) return
    setAxesAndTags(
      current.map((a, i) =>
        i === index ? { ...a, name, tagsName: axisTagName(a) } : a
      ),
      currentDrafts()
    )
  }

  /**
   * Returns whether the value was added (not empty, not a duplicate, the axis
   * not full).
   */
  const addValue = (index: number, rawLabel: string): boolean => {
    const current = currentAxes()
    const axis = current[index]
    const label = rawLabel.trim().slice(0, MAX_VALUE_LENGTH).trim()
    if (!axis || label === '' || axis.values.length >= MAX_VALUES_PER_AXIS) {
      return false
    }
    const normalized = label.toLowerCase()
    if (axis.values.some((v) => v.label.trim().toLowerCase() === normalized)) {
      return false
    }
    const color = axis.colorsEnabled
      ? suggestColor(
          label,
          axis.values.flatMap((v) => (v.color ? [v.color] : []))
        )
      : undefined
    setAxes(
      current.map((a, i) =>
        i === index
          ? {
              ...a,
              values: [...a.values, color ? { label, color } : { label }],
            }
          : a
      )
    )
    pruneStaleStock()
    return true
  }

  /**
   * Turning the badges on gives every value without a colour one; the
   * colours already set (even while the badges were off) are kept.
   */
  const setColorsEnabled = (index: number, enabled: boolean) => {
    const current = currentAxes()
    const axis = current[index]
    if (!axis || (axis.colorsEnabled ?? false) === enabled) return
    setAxes(
      current.map((a, i) =>
        i === index
          ? {
              ...a,
              colorsEnabled: enabled,
              ...(enabled ? { values: withSuggestedColors(a.values) } : {}),
            }
          : a
      )
    )
  }

  const setValueColor = (index: number, valueIndex: number, color: string) => {
    const current = currentAxes()
    const value = current[index]?.values[valueIndex]
    const normalized = color.trim().toLowerCase()
    if (!value || value.color === normalized) return
    setAxes(
      current.map((a, i) =>
        i === index
          ? {
              ...a,
              values: a.values.map((v, j) =>
                j === valueIndex ? { ...v, color: normalized } : v
              ),
            }
          : a
      )
    )
  }

  const removeValue = (index: number, valueIndex: number) => {
    const current = currentAxes()
    const axis = current[index]
    const value = axis?.values[valueIndex]
    if (!axis || !value) return
    // Computed on the axes before the removal: positions may shift after.
    setValue(
      'variantStock',
      stockWithoutValue(currentStock(), current, index, value.label),
      DIRTY
    )
    setAxes(
      current.map((a, i) =>
        i === index
          ? { ...a, values: a.values.filter((_, j) => j !== valueIndex) }
          : a
      )
    )
    setDrafts(
      removeValueFromTags(currentDrafts(), axisTagName(axis), value.label)
    )
    pruneStaleStock()
  }

  /**
   * Whether a destructive change would discard stock or unit tags; stale
   * stock keys do not count.
   */
  const hasData = () =>
    hasVariantData(pruneStock(currentStock(), currentAxes()), currentDrafts())

  return {
    axes,
    enabled: axes.length > 0,
    enable,
    disable,
    addSecondAxis,
    removeAxis,
    renameAxis,
    addValue,
    removeValue,
    setColorsEnabled,
    setValueColor,
    hasData,
  }
}
