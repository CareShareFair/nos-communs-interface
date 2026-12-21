import { HStack, RadioGroup, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuBadgeEuro } from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions'
import { PeriodConfigForm } from '@/components/molecules/Form/Pooling/Material/PeriodConfig'
import {
  useGlobalPeriodConfig,
  usePeriodConfigActions,
} from '@/stores/pooling/periodConfigStore'

export interface PricingGroupProps {
  currencySymbol: string
  summary: string
}

/** Default pricing of the material: single price or one price per period. */
export const PricingGroup = ({
  currencySymbol,
  summary,
}: PricingGroupProps) => {
  const { t } = useTranslation()
  const { pricingMode } = useGlobalPeriodConfig()
  const actions = usePeriodConfigActions()

  return (
    <GroupAccordionItem
      value="pricing"
      icon={<LuBadgeEuro size={20} />}
      colorScheme="yellow"
      title={t('pooling.form.conditions.groups.pricing.title')}
      summary={summary}
    >
      <VStack gap={6} align="stretch">
        <RadioGroup.Root
          value={pricingMode}
          onValueChange={(e) =>
            actions.setGlobalPricingMode(e.value as 'simple' | 'periods')
          }
        >
          <HStack gap={4}>
            <RadioGroup.Item value="simple">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>
                {t('pooling.form.conditions.pricingMode.simple')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
            <RadioGroup.Item value="periods">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>
                {t('pooling.form.conditions.pricingMode.periods')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
          </HStack>
        </RadioGroup.Root>

        {/* Keyed on the mode so switching remounts the form with fresh state */}
        <PeriodConfigForm
          key={pricingMode}
          scope="global"
          showPricingModeToggle={false}
          currencySymbol={currencySymbol}
          isSimpleMode={pricingMode === 'simple'}
          hideDuration={true}
        />
      </VStack>
    </GroupAccordionItem>
  )
}
