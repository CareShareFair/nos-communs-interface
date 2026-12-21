import { Box, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import type { StockAlternative } from './stockCombination'
import { alternativeText, STOCK_KEY, stockUnit } from './stockText'

type Props = {
  alternative: StockAlternative
  /** How the material is reached: a button opening its preview, a link to its page. */
  renderName: (name: string) => ReactNode
}

/**
 * The best single pickup, said discreetly beside the combination kept: "Or a single pickup:
 * Folding chair · Gétigné Collectif · 236 km round trip · free". The combination wins on the
 * loop (or on the price when the loops are close); this says what one trip would have cost.
 */
export const StockAlternativeNote = ({ alternative, renderName }: Props) => {
  const { t, i18n } = useTranslation()
  const text = alternativeText(alternative, {
    t,
    locale: i18n?.language ?? 'fr',
    unit: stockUnit(t),
  })

  return (
    <Box
      role="group"
      aria-label={t(`${STOCK_KEY}.alternative.label`)}
      data-testid="stock-alternative"
    >
      <Text textStyle="sm" color="fg.muted">
        {text.lead} {renderName(text.name)}
        {text.details && <> · {text.details}</>}
      </Text>
    </Box>
  )
}
