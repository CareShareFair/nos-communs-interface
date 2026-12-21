import { Box, Button, HStack, IconButton, Text, VStack } from '@chakra-ui/react'
import React, { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuEyeOff, LuMinus, LuPlus, LuWand } from 'react-icons/lu'

import { HourlyTimeline } from '@/components/molecules/Booking/HourlyTimeline'

interface Props {
  hourAvailability:
    | Map<number, { available: number; total: number }>
    | undefined
  operatingStart: number
  operatingEnd: number
  initialStartHour: number
  initialEndHour: number
  requestedQuantity: number
  totalUnits: number
  onResolve: (startTime: string, endTime: string, qty: number) => void
  onSkip: () => void
}

function toTimeStr(h: number): string {
  return `${String(h).padStart(2, '0')}:00`
}

function getAvail(
  hourAvail: Map<number, { available: number; total: number }> | undefined,
  totalUnits: number,
  h: number
): number {
  return hourAvail?.get(h)?.available ?? totalUnits
}

function checkBandFits(
  hourAvail: Map<number, { available: number; total: number }> | undefined,
  totalUnits: number,
  startH: number,
  endH: number,
  qty: number
): boolean {
  for (let h = startH; h < endH; h++) {
    if (getAvail(hourAvail, totalUnits, h) < qty) return false
  }
  return true
}

function suggestWindow(
  hourAvail: Map<number, { available: number; total: number }> | undefined,
  totalUnits: number,
  opStart: number,
  opEnd: number,
  duration: number,
  qty: number,
  prefStart: number
): { startHour: number; endHour: number } | null {
  let best: { startHour: number; endHour: number; dist: number } | null = null
  for (let s = opStart; s + duration <= opEnd; s++) {
    if (checkBandFits(hourAvail, totalUnits, s, s + duration, qty)) {
      const dist = Math.abs(s - prefStart)
      if (!best || dist < best.dist)
        best = { startHour: s, endHour: s + duration, dist }
    }
  }
  return best ? { startHour: best.startHour, endHour: best.endHour } : null
}

export const ConflictFrise = ({
  hourAvailability,
  operatingStart,
  operatingEnd,
  initialStartHour,
  initialEndHour,
  requestedQuantity,
  totalUnits,
  onResolve,
  onSkip,
}: Props) => {
  const { t } = useTranslation()
  const duration = initialEndHour - initialStartHour

  const [bandStart, setBandStart] = useState(initialStartHour)
  const [bandEnd, setBandEnd] = useState(initialEndHour)
  const [qty, setQty] = useState(requestedQuantity)

  // Reset when conflict changes
  useEffect(() => {
    setBandStart(initialStartHour)
    setBandEnd(initialEndHour)
    setQty(requestedQuantity)
  }, [initialStartHour, initialEndHour, requestedQuantity])

  const bandFits = useMemo(
    () => checkBandFits(hourAvailability, totalUnits, bandStart, bandEnd, qty),
    [hourAvailability, totalUnits, bandStart, bandEnd, qty]
  )

  const suggestion = useMemo(
    () =>
      suggestWindow(
        hourAvailability,
        totalUnits,
        operatingStart,
        operatingEnd,
        duration,
        qty,
        initialStartHour
      ),
    [
      hourAvailability,
      totalUnits,
      operatingStart,
      operatingEnd,
      duration,
      qty,
      initialStartHour,
    ]
  )

  const isSuggestionActive =
    suggestion != null &&
    !(
      suggestion.startHour === bandStart &&
      suggestion.endHour === bandEnd &&
      bandFits
    )

  const handleChange = (start: number, end: number) => {
    setBandStart(start)
    setBandEnd(end)
  }

  const handleHalfDay = (mode: 'morning' | 'afternoon') => {
    const opSplit = Math.min(13, operatingEnd)
    if (mode === 'morning') {
      setBandStart(operatingStart)
      setBandEnd(Math.min(operatingStart + duration, opSplit))
    } else {
      const start = Math.max(opSplit, operatingEnd - duration)
      setBandStart(start)
      setBandEnd(Math.min(start + duration, operatingEnd))
    }
  }

  return (
    <VStack align="stretch" gap={3}>
      {/* Existing HourlyTimeline — reuse exact same frise as single-day booking */}
      <HourlyTimeline
        startHour={bandStart}
        endHour={bandEnd}
        opStart={operatingStart}
        opEnd={operatingEnd}
        opSplit={Math.min(13, operatingEnd)}
        hourAvailability={hourAvailability}
        requestedQuantity={qty}
        onChange={handleChange}
        onPickHalfDay={handleHalfDay}
      />

      {/* Suggestion */}
      {isSuggestionActive && suggestion && (
        <Box
          as="button"
          w="full"
          display="flex"
          alignItems="center"
          gap={3}
          px={4}
          py={3}
          borderRadius="xl"
          style={{
            background: 'rgba(72, 187, 120, 0.1)',
            border: '1px dashed rgba(72, 187, 120, 0.5)',
          }}
          _hover={{ background: 'rgba(72, 187, 120, 0.16)' }}
          textAlign="left"
          onClick={() => {
            setBandStart(suggestion.startHour)
            setBandEnd(suggestion.endHour)
          }}
        >
          <Box color="green.500" flexShrink={0}>
            <LuWand size={15} />
          </Box>
          <Text fontSize="sm" flex={1}>
            {t('pooling.booking.recurrence.conflicts.suggestSlot', {
              startTime: toTimeStr(suggestion.startHour),
              endTime: toTimeStr(suggestion.endHour),
            })}
          </Text>
          <Box
            as="span"
            fontSize="xs"
            fontWeight="bold"
            color="green.600"
            _dark={{ color: 'green.300' }}
            bg="green.500/15"
            px={3}
            py={1}
            borderRadius="full"
            flexShrink={0}
          >
            {t('pooling.booking.recurrence.conflicts.suggestChoose')}
          </Box>
        </Box>
      )}

      {!suggestion && (
        <Box
          px={4}
          py={3}
          borderRadius="xl"
          style={{
            background: 'rgba(242, 102, 75, 0.08)',
            border: '1px solid rgba(242, 102, 75, 0.3)',
          }}
        >
          <Text fontSize="sm" color="red.500" _dark={{ color: 'red.400' }}>
            {t('pooling.booking.recurrence.conflicts.noSuggestion', {
              duration: bandEnd - bandStart,
              qty,
            })}
          </Text>
        </Box>
      )}

      {/* Quantity + action buttons */}
      <HStack gap={3} flexWrap="wrap" justify="space-between">
        <HStack
          gap={2}
          px={3}
          py={1.5}
          borderRadius="lg"
          bg="bg.panel"
          borderWidth="1px"
        >
          <Text
            fontSize="xs"
            textTransform="uppercase"
            letterSpacing="0.05em"
            fontWeight="bold"
            color="fg.muted"
          >
            {t('pooling.booking.recurrence.conflicts.quantity')}
          </Text>
          <IconButton
            aria-label="Réduire"
            size="xs"
            variant="ghost"
            disabled={qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            <LuMinus size={12} />
          </IconButton>
          <Text fontSize="sm" fontWeight="bold" minW="4" textAlign="center">
            {qty}
          </Text>
          <IconButton
            aria-label="Augmenter"
            size="xs"
            variant="ghost"
            disabled={qty >= requestedQuantity}
            onClick={() => setQty((q) => Math.min(requestedQuantity, q + 1))}
          >
            <LuPlus size={12} />
          </IconButton>
        </HStack>

        <HStack gap={2} ml="auto">
          <Button
            size="sm"
            variant="ghost"
            colorPalette="gray"
            onClick={onSkip}
          >
            <LuEyeOff size={14} />
            {t('pooling.booking.recurrence.conflicts.ignoreDate')}
          </Button>
          <Button
            size="sm"
            colorPalette="green"
            disabled={!bandFits}
            onClick={() =>
              onResolve(toTimeStr(bandStart), toTimeStr(bandEnd), qty)
            }
          >
            <LuCheck size={14} />
            {t('pooling.booking.recurrence.conflicts.validateSlot')}
          </Button>
        </HStack>
      </HStack>
    </VStack>
  )
}
