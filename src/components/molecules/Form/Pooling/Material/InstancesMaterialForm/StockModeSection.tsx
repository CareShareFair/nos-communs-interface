import { Input } from '@chakra-ui/react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'

import type { EditMaterialFormFormValues } from '../types'
import { OptionsSection } from './OptionsSection'
import type { ImageNode } from './variants/variantImagesUtils'
import { VariantStockGrid } from './variants/VariantStockGrid'
import { stockableAxes } from './variants/variantStockUtils'

/** Stock mode: a quantity per variant combination, or a single quantity. */
export function StockModeSection({ images }: { images: ImageNode[] }) {
  const { t } = useTranslation()
  const { register, watch } = useFormContext<EditMaterialFormFormValues>()
  const variantAxes = watch('variantAxes') ?? []

  if (stockableAxes(variantAxes).length > 0) {
    return <VariantStockGrid axes={variantAxes} images={images} />
  }

  return (
    <OptionsSection
      title={t('pooling.form.options.stockQuantity.sectionTitle')}
      description={t('pooling.form.options.stockQuantity.sectionDescription')}
    >
      <Field
        label={t('pooling.form.options.stockQuantity.label')}
        w="max-content"
      >
        <Input
          type="number"
          min={1}
          max={9999}
          {...register('stockQuantity', {
            valueAsNumber: true,
            min: 1,
            max: 9999,
          })}
        />
      </Field>
    </OptionsSection>
  )
}
