import { Stack } from '@chakra-ui/react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import type { EditMaterialFormFormValues } from '../types'
import { OptionsSection } from './OptionsSection'
import { UnitsTable } from './units/UnitsTable'
import type { useUnitsDraft } from './units/useUnitsDraft'
import { VariantStockSummary } from './variants/VariantStockSummary'
import { stockableAxes } from './variants/variantStockUtils'

type Props = {
  units: ReturnType<typeof useUnitsDraft>
}

/**
 * Units mode: the units table, with the computed stock per variant under it.
 * Stacked, not side by side: the section sits in a half-width column, where a
 * second column would squeeze the table's inline variant selects.
 */
export function UnitsModeSection({ units }: Props) {
  const { t } = useTranslation()
  const { watch } = useFormContext<EditMaterialFormFormValues>()
  const axes = stockableAxes(watch('variantAxes') ?? [])
  const hasAxes = axes.length > 0

  return (
    <OptionsSection
      title={t('pooling.form.options.instances.sectionTitle')}
      description={t('pooling.form.options.instances.sectionDescription', {
        count: units.instances.length,
      })}
    >
      <Stack gap={4}>
        <UnitsTable
          fields={units.fields}
          instances={units.instances}
          addCount={units.addCount}
          onAddCountChange={units.setAddCount}
          onAddInstances={units.addInstances}
          onMenuAction={units.handleMenuAction}
        />
        {hasAxes && (
          <VariantStockSummary axes={axes} drafts={units.instances} />
        )}
      </Stack>
    </OptionsSection>
  )
}
