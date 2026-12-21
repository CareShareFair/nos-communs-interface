import { Separator, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarClock, LuTimer, LuUsers } from 'react-icons/lu'

import { GroupAccordionItem } from '@/components/molecules/accordions'
import { PeriodConfigForm } from '@/components/molecules/Form/Pooling/Material/PeriodConfig'
import {
  useGlobalPeriodConfig,
  usePeriodConfigActions,
} from '@/stores/pooling/periodConfigStore'

import { BookingDelayLimitsFields } from '../components/BookingDelayLimitsFields'
import { LimitToggleRow } from '../components/LimitToggleRow'
import { QuantityLimitsFields } from '../components/QuantityLimitsFields'
import { LimitToggles } from '../hooks/useLimitToggles'

export interface LimitsGroupProps {
  toggles: LimitToggles
  summary: string
}

/** Borrowing limits: duration, quantity per borrower and advance-booking delay. */
export const LimitsGroup = ({ toggles, summary }: LimitsGroupProps) => {
  const { t } = useTranslation()
  const actions = usePeriodConfigActions()
  const {
    simpleMinQuantityPerUser,
    simpleMaxQuantityPerUser,
    minBookingDelay,
    maxBookingDelay,
  } = useGlobalPeriodConfig()

  return (
    <GroupAccordionItem
      value="limits"
      icon={<LuTimer size={20} />}
      colorScheme="blue"
      title={t('pooling.form.conditions.groups.limits.title')}
      summary={summary}
    >
      <VStack gap={5} align="stretch">
        <LimitToggleRow
          icon={<LuTimer size="1em" />}
          label={t(
            'pooling.form.conditions.groups.limits.durationSwitch.label'
          )}
          description={t(
            'pooling.form.conditions.groups.limits.durationSwitch.desc'
          )}
          checked={toggles.duration.enabled}
          onCheckedChange={toggles.duration.onToggle}
        >
          <PeriodConfigForm scope="global" onlyDuration={true} />
        </LimitToggleRow>

        <Separator />

        {/* Quantity per borrower (COM-173) */}
        <LimitToggleRow
          icon={<LuUsers size="1em" />}
          label={t(
            'pooling.form.conditions.groups.limits.quantitySwitch.label'
          )}
          description={t(
            'pooling.form.conditions.groups.limits.quantitySwitch.desc'
          )}
          checked={toggles.quantity.enabled}
          onCheckedChange={toggles.quantity.onToggle}
        >
          <QuantityLimitsFields
            minQuantity={simpleMinQuantityPerUser}
            maxQuantity={simpleMaxQuantityPerUser}
            onMinQuantityChange={actions.setGlobalSimpleMinQuantityPerUser}
            onMaxQuantityChange={actions.setGlobalSimpleMaxQuantityPerUser}
          />
        </LimitToggleRow>

        <Separator />

        {/* Advance-booking delay (COM-194) */}
        <LimitToggleRow
          icon={<LuCalendarClock size="1em" />}
          label={t('pooling.form.conditions.groups.limits.delaySwitch.label')}
          description={t(
            'pooling.form.conditions.groups.limits.delaySwitch.desc'
          )}
          checked={toggles.delay.enabled}
          onCheckedChange={toggles.delay.onToggle}
        >
          <BookingDelayLimitsFields
            minDelay={minBookingDelay}
            maxDelay={maxBookingDelay}
            onMinDelayChange={actions.setGlobalMinBookingDelay}
            onMaxDelayChange={actions.setGlobalMaxBookingDelay}
          />
        </LimitToggleRow>
      </VStack>
    </GroupAccordionItem>
  )
}
