import { Skeleton, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { VariantMatrix } from '@/components/molecules/Form/Pooling/Material/InstancesMaterialForm/variants/VariantMatrix'
import { createVariantStockStore } from '@/components/molecules/Form/Pooling/Material/InstancesMaterialForm/variants/variantStockStore'
import { VariantColorDot } from '@/components/views/pooling/show/variants/composer/VariantColorDot'
import type { VariantAxisView } from '@/components/views/pooling/show/variants/materialVariantsUtils'
import { useMaterialVariantAvailability } from '@/components/views/pooling/show/variants/useMaterialVariantAvailability'

import { toMatrixAxes, variantStockByLabels } from './previewUtils'

type Props = {
  materialId: string
  axes: VariantAxisView[]
}

/**
 * Units in stock per combination of variants (COM-247), read-only: the form's matrix, first
 * axis in rows, second in columns, with the totals.
 */
export const PreviewVariantStock = ({ materialId, axes }: Props) => {
  const { t } = useTranslation()
  const { combinations, loading } = useMaterialVariantAvailability(materialId)
  const [rowsAxis, columnsAxis] = useMemo(() => toMatrixAxes(axes), [axes])
  const totals = useMemo(
    () => createVariantStockStore(variantStockByLabels(axes, combinations)),
    [axes, combinations]
  )

  if (!rowsAxis) {
    return null
  }
  if (loading && combinations.length === 0) {
    return <Skeleton h="24" rounded="md" />
  }
  const stock = totals.get()

  return (
    <VariantMatrix
      rowsAxis={rowsAxis}
      columnsAxis={columnsAxis}
      totals={totals}
      cornerLabel={
        columnsAxis
          ? t('pooling.form.variants.stock.corner', {
              rows: rowsAxis.name,
              columns: columnsAxis.name,
            })
          : undefined
      }
      footerLabel={
        columnsAxis
          ? t('pooling.form.variants.stock.columnTotals', {
              axis: columnsAxis.name,
            })
          : undefined
      }
      renderCell={(_row, _column, key) => {
        const count = stock[key] ?? 0
        return (
          <Text color={count === 0 ? 'fg.subtle' : undefined}>
            {count === 0 ? '–' : count}
          </Text>
        )
      }}
      renderRowStart={(value) =>
        rowsAxis.colorsEnabled && value.color ? (
          <VariantColorDot color={value.color} />
        ) : null
      }
    />
  )
}
