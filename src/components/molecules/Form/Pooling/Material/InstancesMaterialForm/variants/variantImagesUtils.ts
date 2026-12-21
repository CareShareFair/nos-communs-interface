import type { VariantAxisDraft } from './variantsFormUtils'

/** The fields of a material photo the variant stock grid reads. */
export type ImageNode = {
  id: string
  position?: number | null
  contentUrl?: string | null
  alt?: string | null
  variantValues?: {
    edges?: ({ node?: { id: string } | null } | null)[] | null
  } | null
}

/** Ids of the variant values a photo is tagged with. */
export const imageValueIds = (image: ImageNode): string[] =>
  (image.variantValues?.edges ?? [])
    .map((edge) => edge?.node?.id)
    .filter((id): id is string => !!id)

/** The photo shown for a value: the first one tagged with it, by position. */
export const imageForValue = (
  images: ImageNode[],
  valueId: string
): ImageNode | undefined =>
  [...images]
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .find((image) => imageValueIds(image).includes(valueId))

/**
 * A photo's value ids once `valueId` is set on `axisId` (null clears the
 * axis): a photo holds at most one value per axis. Ids of other axes, known
 * or not, are kept.
 */
export function nextImageValueIds(
  currentIds: string[],
  axes: VariantAxisDraft[],
  axisId: string,
  valueId: string | null
): string[] {
  const axisValueIds = new Set(
    (axes.find((axis) => axis.axisId === axisId)?.values ?? [])
      .map((value) => value.valueId)
      .filter((id): id is string => !!id)
  )
  const kept = currentIds.filter(
    (id) => !axisValueIds.has(id) && id !== valueId
  )
  return valueId ? [...kept, valueId] : kept
}
