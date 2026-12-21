import { Box, Center, HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import {
  LuChevronRight,
  LuClock,
  LuSun,
  LuSunrise,
  LuSunset,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import type { BookingPeriod } from '@/domain/booking/types'

import { HourlyTimeline } from '../HourlyTimeline'
import { HourPicker } from './HourPicker'
import type { DayShortcut } from './types'

interface SingleDayPanelProps {
  dayShortcut: DayShortcut
  hasHalfDayPeriod: boolean
  isMorningFullyBlocked: boolean
  isAfternoonFullyBlocked: boolean
  isFullDayFullyBlocked: boolean
  opStart: number
  opEnd: number
  opSplit: number
  startTime: string | null
  endTime: string | null
  displayPeriods: BookingPeriod[]
  effectiveHourAvailability?: Map<number, { available: number; total: number }>
  requestedQuantity: number
  /** Called when a shortcut button or half-day pick is selected. */
  onShortcutChange: (shortcut: DayShortcut) => void
  /** Called when HourlyTimeline drags a custom range (always forces 'hour' mode in the parent). */
  onHourRangeChange: (startH: number, endH: number) => void
  /** Called when a HourPicker changes (start or end). */
  onTimesChange: (start: string, end: string) => void
}

const pad = (n: number) => String(n).padStart(2, '0')
const toTimeStr = (h: number) => `${pad(h)}:00`

export const SingleDayPanel = ({
  dayShortcut,
  hasHalfDayPeriod,
  isMorningFullyBlocked,
  isAfternoonFullyBlocked,
  isFullDayFullyBlocked,
  opStart,
  opEnd,
  opSplit,
  startTime,
  endTime,
  displayPeriods,
  effectiveHourAvailability,
  requestedQuantity,
  onShortcutChange,
  onHourRangeChange,
  onTimesChange,
}: SingleDayPanelProps) => {
  const { t } = useTranslation()

  const currentStartH = parseInt(startTime?.split(':')[0] || String(opStart))
  const currentEndH = parseInt(endTime?.split(':')[0] || String(opEnd))

  return (
    <Box
      pt={2}
      borderTopWidth="1px"
      borderTopColor="gray.100"
      _dark={{ borderTopColor: 'gray.800' }}
    >
      {/* Shortcut buttons */}
      <HStack gap={2} mb={5} flexWrap="wrap">
        <Button
          size="sm"
          variant={dayShortcut === 'hour' ? 'solid' : 'subtle'}
          colorPalette={dayShortcut === 'hour' ? 'purple' : 'gray'}
          onClick={() => onShortcutChange('hour')}
          borderRadius="full"
          fontWeight="800"
        >
          <LuClock /> {t('pooling.booking.shortcuts.hour')}
        </Button>

        {hasHalfDayPeriod && (
          <>
            <Button
              size="sm"
              variant={dayShortcut === 'morning' ? 'solid' : 'subtle'}
              colorPalette={dayShortcut === 'morning' ? 'orange' : 'gray'}
              onClick={() => onShortcutChange('morning')}
              borderRadius="full"
              fontWeight="800"
              disabled={isMorningFullyBlocked}
            >
              <LuSunrise /> {t('pooling.booking.shortcuts.morning')}
            </Button>
            <Button
              size="sm"
              variant={dayShortcut === 'afternoon' ? 'solid' : 'subtle'}
              colorPalette={dayShortcut === 'afternoon' ? 'blue' : 'gray'}
              onClick={() => onShortcutChange('afternoon')}
              borderRadius="full"
              fontWeight="800"
              disabled={isAfternoonFullyBlocked}
            >
              <LuSunset /> {t('pooling.booking.shortcuts.afternoon')}
            </Button>
          </>
        )}

        <Button
          size="sm"
          variant={dayShortcut === 'full' ? 'solid' : 'subtle'}
          colorPalette={dayShortcut === 'full' ? 'brand' : 'gray'}
          onClick={() => onShortcutChange('full')}
          borderRadius="full"
          fontWeight="800"
          disabled={isFullDayFullyBlocked}
        >
          <LuSun /> {t('pooling.booking.shortcuts.fullDay')}
        </Button>
      </HStack>

      {/* Hourly timeline drag handle */}
      <HourlyTimeline
        startHour={currentStartH}
        endHour={currentEndH}
        opStart={opStart}
        opEnd={opEnd}
        opSplit={opSplit}
        periodType={
          displayPeriods.length === 1 ? displayPeriods[0].periodType : undefined
        }
        hourAvailability={effectiveHourAvailability}
        requestedQuantity={requestedQuantity}
        isMorningDisabled={isMorningFullyBlocked}
        isAfternoonDisabled={isAfternoonFullyBlocked}
        onChange={(s, e) => onHourRangeChange(s, e)}
        onPickHalfDay={(m) => onShortcutChange(m)}
      />

      {/* Fine-grained hour pickers (only in hour mode) */}
      {dayShortcut === 'hour' && (
        <HStack gap={4} mb={6} align="flex-end">
          <HourPicker
            label={t('pooling.booking.time.startTime')}
            value={currentStartH}
            min={opStart}
            max={opEnd - 1}
            onChange={(h) => {
              const newEnd = h >= currentEndH ? h + 1 : currentEndH
              onTimesChange(toTimeStr(h), toTimeStr(newEnd))
            }}
          />
          <Center pb={4} color="gray.300">
            <LuChevronRight size={24} />
          </Center>
          <HourPicker
            label={t('pooling.booking.time.endTime')}
            value={currentEndH}
            min={opStart + 1}
            max={opEnd}
            onChange={(h) => {
              const newStart = h <= currentStartH ? h - 1 : currentStartH
              onTimesChange(toTimeStr(newStart), toTimeStr(h))
            }}
          />
        </HStack>
      )}
    </Box>
  )
}
