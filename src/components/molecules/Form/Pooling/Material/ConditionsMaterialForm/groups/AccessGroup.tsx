import { VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuLock } from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions'
import {
  useGlobalPeriodConfig,
  usePeriodConfigActions,
} from '@/stores/pooling/periodConfigStore'

import { AvailabilityScopeSelector } from '../AvailabilityScopeSelector'

export interface AccessGroupProps {
  summary: string
}

/** Who may book the material by default: members, communities or both. */
export const AccessGroup = ({ summary }: AccessGroupProps) => {
  const { t } = useTranslation()
  const { availabilityScope } = useGlobalPeriodConfig()
  const actions = usePeriodConfigActions()

  return (
    <GroupAccordionItem
      value="access"
      icon={<LuLock size={20} />}
      colorScheme="pink"
      title={t('pooling.form.conditions.groups.access.title')}
      summary={summary}
    >
      <VStack gap={5} align="stretch">
        <AvailabilityScopeSelector
          value={availabilityScope}
          onChange={actions.setGlobalAvailabilityScope}
          label={t('pooling.form.conditions.availabilityScope.labelDefault')}
        />
      </VStack>
    </GroupAccordionItem>
  )
}
