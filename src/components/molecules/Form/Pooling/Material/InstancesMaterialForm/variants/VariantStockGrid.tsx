import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { OptionsSection } from '../OptionsSection'
import { StockCellInput } from './StockCellInput'
import { useVariantStockDraft } from './useVariantStockDraft'
import type { ImageNode } from './variantImagesUtils'
import { StockSum, VariantMatrix } from './VariantMatrix'
import type { VariantAxisDraft } from './variantsFormUtils'
import { combinations, stockableAxes } from './variantStockUtils'
import { VariantValueThumbnail } from './VariantValueThumbnail'

type Props = {
  axes: VariantAxisDraft[]
  images: ImageNode[]
}

/**
 * Stock per variant combination (COM-247): first axis as rows (with a photo
 * per value), second axis as columns. An empty cell means the combination
 * does not exist. The quantities live in a local store (see
 * `useVariantStockDraft`): a click re-renders its cell and the totals only.
 */
export function VariantStockGrid({ axes, images }: Props) {
  const { t } = useTranslation()
  const store = useVariantStockDraft()
  const [rowsAxis, columnsAxis] = stockableAxes(axes)
  if (!rowsAxis) return null

  return (
    <OptionsSection
      title={t('pooling.form.variants.stock.title')}
      description={t('pooling.form.variants.stock.hint')}
      action={
        <Text
          fontSize="sm"
          fontWeight="semibold"
          color="brand.fg"
          whiteSpace="nowrap"
        >
          {/* Its own subscriber, so that a click does not re-render the grid. */}
          <StockSum
            source={store}
            keys={combinations(axes).map((combo) => combo.key)}
            format={(count) =>
              t('pooling.form.variants.stock.total', { count })
            }
          />
        </Text>
      }
    >
      <VariantMatrix
        rowsAxis={rowsAxis}
        columnsAxis={columnsAxis}
        totals={store}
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
        renderCell={(row, column, key) => (
          <StockCellInput
            store={store}
            stockKey={key}
            label={
              column === undefined
                ? row
                : t('pooling.form.variants.stock.cell', { row, column })
            }
          />
        )}
        renderRowStart={(value) => (
          <VariantValueThumbnail
            axes={axes}
            axis={rowsAxis}
            value={value}
            images={images}
          />
        )}
      />
    </OptionsSection>
  )
}
