import { Heading, SimpleGrid } from '@chakra-ui/react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import { Field } from '@/components/ui/field'

import type { EditMaterialFormFormValues } from '../../types'
import { stockableAxes } from '../variants/variantStockUtils'
import { UnitVariantSelect } from './UnitVariantSelect'

/** The unit's variant in the edit dialog: one select per axis. */
export function UnitVariantFields({ index }: { index: number }) {
  const { t } = useTranslation()
  const { watch } = useFormContext<EditMaterialFormFormValues>()
  const axes = stockableAxes(watch('variantAxes') ?? [])

  if (axes.length === 0) return null

  return (
    <>
      <Heading size="sm" color="fg.muted" mt={2}>
        {t('pooling.form.variants.unitSection')}
      </Heading>
      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
        {axes.map((axis) => (
          <Field key={axis.axisId ?? axis.name} label={axis.name}>
            <UnitVariantSelect index={index} axis={axis} size="md" />
          </Field>
        ))}
      </SimpleGrid>
    </>
  )
}
