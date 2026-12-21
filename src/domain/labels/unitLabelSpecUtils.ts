/** One variant value as carried on a unit's `variantValues` connection node. */
export type LabelInstanceVariantValue = {
  label: string
  axis: { position: number }
}

/** Shape of a `MaterialInstance` carrying its `variantValues` connection. */
export type LabelInstanceWithVariants = {
  variantValues?: {
    edges?: Array<{ node?: LabelInstanceVariantValue | null } | null> | null
  } | null
}

/**
 * Builds the unit's variant combination label ("Rouge · M"), values ordered
 * by their axis position. Empty when the instance carries no variant value.
 */
export const instanceVariantLabel = (
  instance: LabelInstanceWithVariants
): string =>
  (instance.variantValues?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is LabelInstanceVariantValue => node != null)
    .sort((a, b) => a.axis.position - b.axis.position)
    .map((value) => value.label)
    .join(' · ')

/**
 * Builds the unit label subtitle, variant first so an ellipsis on overflow
 * hits the material name rather than the combination ("Rouge · M · T-shirt").
 * Falls back to whichever of the two is present, and to `undefined` when
 * neither is.
 */
export const unitLabelSubtitle = (
  materialName: string | null | undefined,
  variantLabel: string
): string | undefined => {
  const parts = [variantLabel, materialName].filter(
    (part): part is string => !!part
  )
  return parts.length > 0 ? parts.join(' · ') : undefined
}
