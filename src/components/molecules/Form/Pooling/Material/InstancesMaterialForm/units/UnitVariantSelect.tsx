import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'

import type { EditMaterialFormFormValues } from '../../types'
import {
  axisTagName,
  type VariantAxisDraft,
} from '../variants/variantsFormUtils'

type Props = {
  index: number
  axis: VariantAxisDraft
  size?: 'xs' | 'sm' | 'md'
  /** Accessible name; defaults to the axis name. */
  ariaLabel?: string
}

const normalize = (label: string) => label.trim().toLowerCase()

/**
 * Which value of `axis` the unit at `index` carries, or "not specified".
 * Axis names can contain dots or spaces, so the tags object is written whole
 * rather than per field.
 */
export function UnitVariantSelect({
  index,
  axis,
  size = 'xs',
  ariaLabel,
}: Props) {
  const { t } = useTranslation()
  const { watch, setValue } = useFormContext<EditMaterialFormFormValues>()
  const tags = watch(`instancesDraft.${index}.variantTags`) ?? {}
  const labels = axis.values
    .map((value) => value.label.trim())
    .filter((label) => label !== '')
  // Case-insensitive, like stockFromTags: "rouge" still selects "Rouge".
  const tagName = axisTagName(axis)
  const current = tags[tagName]
  const selected =
    current === undefined
      ? ''
      : (labels.find((label) => normalize(label) === normalize(current)) ?? '')

  return (
    <NativeSelectRoot size={size}>
      <NativeSelectField
        aria-label={ariaLabel ?? axis.name}
        value={selected}
        onChange={(event) =>
          setValue(
            `instancesDraft.${index}.variantTags`,
            { ...tags, [tagName]: event.target.value },
            { shouldDirty: true }
          )
        }
        items={[
          { value: '', label: t('pooling.form.variants.units.none') },
          ...labels.map((label) => ({ value: label, label })),
        ]}
      />
    </NativeSelectRoot>
  )
}
