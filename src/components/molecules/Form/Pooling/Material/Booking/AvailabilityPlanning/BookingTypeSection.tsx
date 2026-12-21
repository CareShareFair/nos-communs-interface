import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LuRepeat } from 'react-icons/lu'

import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { DATA_TOUR_RECURRING_BOOKING } from '@/productTour/tourIds'
import { formatRecurrenceConfig } from '@/utils/formatRecurrenceRule'

import { type RecurrenceConfig, RecurrenceFields } from './RecurrenceFields'

type Props = {
  isRecurring: boolean
  onRecurringChange: (recurring: boolean) => void
  config: RecurrenceConfig
  onConfigChange: (config: RecurrenceConfig) => void
  startDate: string | null
  endDate: string | null
  startTime?: string | null
  endTime?: string | null
  onStartDateChange: (newStart: string, newEnd: string) => void
  weekStartsOn: 0 | 1
}

/**
 * "Type de réservation" (one-off or recurring) of the period step. An option like any other
 * (COM-274): a plain panel with the muted section title of the price grid below it, a standard
 * select, no gradient nor accent colour.
 */
export const BookingTypeSection = ({
  isRecurring,
  onRecurringChange,
  config,
  onConfigChange,
  startDate,
  endDate,
  startTime,
  endTime,
  onStartDateChange,
  weekStartsOn,
}: Props) => {
  const { t, i18n } = useTranslation()
  const titleId = useId()

  return (
    <Box
      p={4}
      bg="bg.panel"
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="lg"
      data-tour={DATA_TOUR_RECURRING_BOOKING.typeSelector}
    >
      <VStack align="stretch" gap={3}>
        <HStack gap={2} color="fg.muted">
          <LuRepeat aria-hidden />
          <Text id={titleId} fontSize="sm" fontWeight="semibold">
            {t('pooling.booking.recurrence.sectionTitle')}
          </Text>
        </HStack>

        <NativeSelectRoot>
          <NativeSelectField
            value={isRecurring ? 'recurring' : 'one_off'}
            onChange={(e) => onRecurringChange(e.target.value === 'recurring')}
            aria-labelledby={titleId}
          >
            <option value="one_off">
              {t('pooling.booking.recurrence.type.oneOff')}
            </option>
            <option value="recurring">
              {t('pooling.booking.recurrence.type.recurring')}
            </option>
          </NativeSelectField>
        </NativeSelectRoot>

        {isRecurring && (
          <Box data-tour={DATA_TOUR_RECURRING_BOOKING.configFields}>
            <RecurrenceFields
              config={config}
              onChange={onConfigChange}
              startDate={startDate}
              endDate={endDate}
              onStartDateChange={onStartDateChange}
              weekStartsOn={weekStartsOn}
            />
            <Text fontSize="sm" color="fg.muted" fontStyle="italic" mt={2}>
              {formatRecurrenceConfig(
                config,
                startDate,
                i18n.language,
                t,
                startTime,
                endTime
              )}
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  )
}
