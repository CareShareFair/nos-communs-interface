import { useMutation } from '@apollo/client/react'
import { useTranslation } from 'react-i18next'
import { LuLayers } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuItemGroup,
  MenuRadioItem,
  MenuRadioItemGroup,
  MenuRoot,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/menu'
import { TagImageVariantsDocument } from '@/graphql/api/generated'

import { nextImageValueIds } from '../InstancesMaterialForm/variants/variantImagesUtils'
import type { VariantAxisDraft } from '../InstancesMaterialForm/variants/variantsFormUtils'

type Props = {
  imageId: string
  /** Saved axes only: a value needs an id before a photo can point at it. */
  axes: VariantAxisDraft[]
  valueIds: string[]
}

/**
 * Which variant a photo shows ("Rouge", or "Rouge" + "S"). Untagged photos
 * show the material in general and stay visible whatever is picked.
 */
export function ImageVariantMenu({ imageId, axes, valueIds }: Props) {
  const { t } = useTranslation()
  const [tagImage, { loading }] = useMutation(TagImageVariantsDocument)

  const selectedByAxis = new Map(
    axes.map((axis) => [
      axis.axisId,
      axis.values.find((value) => valueIds.includes(value.valueId ?? ''))
        ?.valueId ?? '',
    ])
  )
  const summary = axes
    .flatMap((axis) =>
      axis.values
        .filter((value) => valueIds.includes(value.valueId ?? ''))
        .map((value) => value.label)
    )
    .join(' · ')

  const save = (variantValueIds: string[]) =>
    tagImage({
      variables: { id: imageId, variantValueIds },
      onError: () =>
        toast.error(t('toasts:pooling.form.images.variants.error')),
    })

  return (
    <MenuRoot closeOnSelect={false} positioning={{ placement: 'bottom-start' }}>
      <MenuTrigger asChild>
        <Button size="2xs" variant="ghost" loading={loading} mt={1}>
          <LuLayers />
          {summary || t('pooling.form.images.variants.all')}
        </Button>
      </MenuTrigger>
      <MenuContent>
        {axes.map((axis, index) => (
          <MenuItemGroup key={axis.axisId} title={axis.name}>
            {index > 0 && <MenuSeparator />}
            <MenuRadioItemGroup
              value={selectedByAxis.get(axis.axisId) ?? ''}
              onValueChange={({ value }) =>
                void save(
                  nextImageValueIds(
                    valueIds,
                    axes,
                    axis.axisId ?? '',
                    value || null
                  )
                )
              }
            >
              <MenuRadioItem value="">
                {t('pooling.form.images.variants.anyValue')}
              </MenuRadioItem>
              {axis.values.map((value) => (
                <MenuRadioItem key={value.valueId} value={value.valueId ?? ''}>
                  {value.label}
                </MenuRadioItem>
              ))}
            </MenuRadioItemGroup>
          </MenuItemGroup>
        ))}
        <MenuSeparator />
        <MenuItem value="reset" onClick={() => void save([])}>
          {t('pooling.form.images.variants.reset')}
        </MenuItem>
      </MenuContent>
    </MenuRoot>
  )
}
