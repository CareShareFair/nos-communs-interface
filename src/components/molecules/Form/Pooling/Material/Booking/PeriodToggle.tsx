import { RadioGroup, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { RentalPeriodType } from '@/graphql/api/generated'

export type PeriodMode = 'hour' | 'halfDay'
export type HalfDayOption = 'morning' | 'afternoon' | 'full'

interface PeriodToggleProps {
  mode: PeriodMode
  onModeChange: (mode: PeriodMode) => void
  halfDayOption?: HalfDayOption
  onHalfDayOptionChange?: (option: HalfDayOption) => void
  hourEnabled: boolean
  halfDayEnabled: boolean
}

export const PeriodToggle = ({
  mode,
  onModeChange,
  halfDayOption = 'full',
  onHalfDayOptionChange,
  hourEnabled,
  halfDayEnabled,
}: PeriodToggleProps) => {
  const { t } = useTranslation()

  // Only show if both hour and halfDay are enabled
  if (!hourEnabled || !halfDayEnabled) {
    return null
  }

  return (
    <Stack gap="4">
      <RadioGroup.Root
        value={mode}
        onValueChange={(e) => onModeChange(e.value as PeriodMode)}
      >
        <Stack direction="row" gap="4">
          <RadioGroup.Item value="halfDay">
            <RadioGroup.ItemHiddenInput />
            <RadioGroup.ItemIndicator />
            <RadioGroup.ItemText>
              {t('pooling.show.booking.period.toggle.halfDay')}
            </RadioGroup.ItemText>
          </RadioGroup.Item>
          <RadioGroup.Item value="hour">
            <RadioGroup.ItemHiddenInput />
            <RadioGroup.ItemIndicator />
            <RadioGroup.ItemText>
              {t('pooling.show.booking.period.toggle.hour')}
            </RadioGroup.ItemText>
          </RadioGroup.Item>
        </Stack>
      </RadioGroup.Root>

      {mode === 'halfDay' && onHalfDayOptionChange && (
        <RadioGroup.Root
          value={halfDayOption}
          onValueChange={(e) => onHalfDayOptionChange(e.value as HalfDayOption)}
        >
          <Stack gap="2">
            <RadioGroup.Item value="morning">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>
                {t('pooling.show.booking.period.halfDay.morning')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
            <RadioGroup.Item value="afternoon">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>
                {t('pooling.show.booking.period.halfDay.afternoon')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
            <RadioGroup.Item value="full">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText>
                {t('pooling.show.booking.period.halfDay.full')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
          </Stack>
        </RadioGroup.Root>
      )}
    </Stack>
  )
}
