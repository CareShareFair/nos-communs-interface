import { SimpleGrid } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPlus } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import { useVariantAxes } from './useVariantAxes'
import { VariantAxisCard } from './VariantAxisCard'

/** The (at most two) axis cards, with a placeholder to add the second one. */
export function VariantAxesEditor() {
  const { t } = useTranslation()
  const { axes, addSecondAxis } = useVariantAxes()

  return (
    <SimpleGrid columns={{ base: 1, md: 2 }} gap={3}>
      <VariantAxisCard index={0} />
      {axes.length > 1 ? (
        <VariantAxisCard index={1} />
      ) : (
        <Button
          variant="outline"
          borderStyle="dashed"
          borderRadius="lg"
          color="fg.muted"
          h="auto"
          minH="32"
          onClick={addSecondAxis}
        >
          <LuPlus aria-hidden />
          {t('pooling.form.variants.axis.addSecond')}
        </Button>
      )}
    </SimpleGrid>
  )
}
