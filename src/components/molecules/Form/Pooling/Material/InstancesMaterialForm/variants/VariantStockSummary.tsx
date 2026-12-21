import { Box, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { MaterialInstanceDraft } from '../../types'
import { VariantMatrix } from './VariantMatrix'
import type { VariantAxisDraft } from './variantsFormUtils'
import { stockableAxes, stockFromTags } from './variantStockUtils'

type Props = {
  axes: VariantAxisDraft[]
  drafts: MaterialInstanceDraft[]
}

/**
 * Units mode (COM-247): stock per combination, counted from the units' tags.
 * Read-only — it changes as units are added or re-tagged.
 */
export function VariantStockSummary({ axes, drafts }: Props) {
  const { t } = useTranslation()
  const [rowsAxis, columnsAxis] = stockableAxes(axes)
  if (!rowsAxis) return null

  const stock = stockFromTags(
    drafts.map((draft) => draft.variantTags ?? {}),
    axes
  )
  // Each unit with a complete combination is counted exactly once.
  const counted = Object.values(stock).reduce((sum, n) => sum + n, 0)
  const incomplete = drafts.length - counted

  return (
    <Box borderWidth="1px" borderRadius="lg" p={4} alignSelf="start">
      <Text fontWeight="semibold" fontSize="sm" mb={2}>
        {t('pooling.form.variants.units.summaryTitle')}
      </Text>
      <VariantMatrix
        rowsAxis={rowsAxis}
        columnsAxis={columnsAxis}
        renderCell={(_row, _column, key) => {
          const count = stock[key] ?? 0
          return (
            <Text color={count === 0 ? 'fg.subtle' : undefined}>
              {count === 0 ? '–' : count}
            </Text>
          )
        }}
      />
      <Text fontSize="xs" color="fg.muted" mt={3}>
        {t('pooling.form.variants.units.summaryHint')}
      </Text>
      {incomplete > 0 && (
        <Text fontSize="xs" color="fg.warning" mt={1}>
          {t('pooling.form.variants.units.incomplete', { count: incomplete })}
        </Text>
      )}
    </Box>
  )
}
