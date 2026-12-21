import { useMutation } from '@apollo/client/react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { TagImageVariantsDocument } from '@/graphql/api/generated'

import {
  type ImageNode,
  imageValueIds,
  nextImageValueIds,
} from './variantImagesUtils'
import type { VariantAxisDraft } from './variantsFormUtils'

/**
 * Tags one photo with a variant value, or untags it. Each call touches one
 * photo only: several photos may show the same value. The mutation returns
 * the photo's values, so Apollo's normalized cache updates every query
 * holding that photo without a refetch.
 */
export function useTagImageVariant(
  images: ImageNode[],
  axes: VariantAxisDraft[]
) {
  const { t } = useTranslation()
  const [tagImage, { loading }] = useMutation(TagImageVariantsDocument)

  const currentIds = (imageId: string): string[] => {
    const image = images.find((candidate) => candidate.id === imageId)
    return image ? imageValueIds(image) : []
  }

  const save = async (imageId: string, variantValueIds: string[]) => {
    try {
      await tagImage({ variables: { id: imageId, variantValueIds } })
      return true
    } catch {
      toast.error(t('toasts:pooling.form.images.variants.error'))
      return false
    }
  }

  /** Sets `valueId` (null clears) as the photo's value on `axisId`. */
  const setValueOnImage = (
    imageId: string,
    axisId: string,
    valueId: string | null
  ): Promise<boolean> =>
    save(imageId, nextImageValueIds(currentIds(imageId), axes, axisId, valueId))

  /** Takes `valueId` off one photo, leaving its other axis untouched. */
  const removeValueFromImage = (
    imageId: string,
    valueId: string
  ): Promise<boolean> => {
    const ids = currentIds(imageId)
    const axisId = axes.find((axis) =>
      axis.values.some((value) => value.valueId === valueId)
    )?.axisId
    return save(
      imageId,
      axisId
        ? nextImageValueIds(ids, axes, axisId, null)
        : ids.filter((id) => id !== valueId)
    )
  }

  return { setValueOnImage, removeValueFromImage, loading }
}
