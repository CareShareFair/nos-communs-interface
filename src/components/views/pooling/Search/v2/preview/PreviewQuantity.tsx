import { Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { VariantAxisView } from '@/components/views/pooling/show/variants/materialVariantsUtils'

import { PreviewVariantStock } from './PreviewVariantStock'

type Props = {
  materialId: string
  stock: number
  /** Variant axes: the stock is then told per combination. */
  axes: VariantAxisView[]
}

/**
 * How many units the material has, for information: the quantity is picked when booking, not
 * here. With variants, the stock of each combination (`PreviewVariantStock`). Shown only for a
 * material with several units (`PreviewAccordion`).
 */
export const PreviewQuantity = ({ materialId, stock, axes }: Props) => {
  const { t } = useTranslation()

  if (axes.length > 0) {
    return <PreviewVariantStock materialId={materialId} axes={axes} />
  }

  return (
    <Text textStyle="sm">
      {t('pooling.search.v2.preview.quantity.stock', { count: stock })}
    </Text>
  )
}
