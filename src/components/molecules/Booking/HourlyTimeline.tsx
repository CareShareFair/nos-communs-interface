import { Box, Flex, HStack, Icon, Text } from '@chakra-ui/react'
import { motion } from 'framer-motion'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'

import { useColorModeValue } from '@/components/ui/color-mode'

const MotionBox = motion.create(Box as any)

interface HourlyTimelineProps {
  /** Start hour (9-18) */
  startHour: number
  /** End hour (9-18) */
  endHour: number
  /** Operating hours start */
  opStart?: number
  /** Operating hours end */
  opEnd?: number
  /** Split hour for morning/afternoon */
  opSplit?: number
  /** Period type (for coloring) */
  periodType?: string
  /** Per-hour availability: key is hour (opStart–opEnd-1), value is { available, total } */
  hourAvailability?: Map<number, { available: number; total: number }>
  /** Number of instances/units the user is requesting */
  requestedQuantity?: number
  /** Whether the morning zone is fully blocked (disables morning zone click) */
  isMorningDisabled?: boolean
  /** Whether the afternoon zone is fully blocked (disables afternoon zone click) */
  isAfternoonDisabled?: boolean
  /** Change handler */
  onChange: (start: number, end: number) => void
  /** Shortcut pick handler for half-days */
  onPickHalfDay?: (mode: 'morning' | 'afternoon') => void
}

export const HourlyTimeline = ({
  startHour,
  endHour,
  opStart = 9,
  opEnd = 18,
  opSplit = 13,
  periodType,
  hourAvailability,
  requestedQuantity = 1,
  isMorningDisabled = false,
  isAfternoonDisabled = false,
  onChange,
  onPickHalfDay,
}: HourlyTimelineProps) => {
  const { t } = useTranslation()
  const nHours = opEnd - opStart
  const hours = Array.from({ length: nHours }, (_, i) => opStart + i)

  const [drag, setDrag] = useState<{ anchor: number; hover: number } | null>(
    null
  )
  const trackRef = useRef<HTMLDivElement>(null)

  const handleMouseUp = useCallback(() => {
    if (drag) {
      const a = Math.min(drag.anchor, drag.hover)
      const b = Math.max(drag.anchor, drag.hover)
      onChange(opStart + a, opStart + b + 1)
      setDrag(null)
    }
  }, [drag, onChange, opStart])

  useEffect(() => {
    if (drag) {
      window.addEventListener('mouseup', handleMouseUp)
      return () => window.removeEventListener('mouseup', handleMouseUp)
    }
  }, [drag, handleMouseUp])

  const isDragging = drag !== null
  const displayStartIdx = isDragging
    ? Math.min(drag.anchor, drag.hover)
    : startHour - opStart
  const displayEndIdx = isDragging
    ? Math.max(drag.anchor, drag.hover) + 1
    : endHour - opStart

  const left = (displayStartIdx / nHours) * 100
  const width = ((displayEndIdx - displayStartIdx) / nHours) * 100

  const morningHrs = opSplit - opStart
  const afternoonHrs = opEnd - opSplit

  const trackBg = useColorModeValue('gray.50', 'gray.950')
  const borderCol = useColorModeValue('gray.200', 'gray.800')

  const morningGrad = useColorModeValue(
    'linear-gradient(180deg, rgba(255, 222, 89, 0.15) 0%, transparent 100%)',
    'linear-gradient(180deg, rgba(255, 222, 89, 0.25) 0%, transparent 100%)'
  )
  const afternoonGrad = useColorModeValue(
    'linear-gradient(180deg, rgba(26, 102, 255, 0.08) 0%, transparent 100%)',
    'linear-gradient(180deg, rgba(26, 102, 255, 0.15) 0%, transparent 100%)'
  )

  const bandBg = useColorModeValue('purple.100/40', 'purple.900/30')
  const bandBorder = useColorModeValue('purple.300', 'purple.600')
  const bandText = useColorModeValue('purple.800', 'purple.100')

  const formatHour = (h: number) => `${String(h).padStart(2, '0')}:00`
  const selectedHoursCount = displayEndIdx - displayStartIdx

  return (
    <Box mt={4}>
      <Flex
        ref={trackRef}
        position="relative"
        h="94px"
        borderRadius="18px"
        overflow="hidden"
        bg={trackBg}
        borderWidth="1px"
        borderColor={borderCol}
        userSelect="none"
      >
        {/* Morning zone */}
        <Box
          flex={morningHrs}
          bg={morningGrad}
          cursor={isMorningDisabled ? 'not-allowed' : 'pointer'}
          _hover={
            isMorningDisabled ? undefined : { filter: 'brightness(1.05)' }
          }
          opacity={isMorningDisabled ? 0.45 : 1}
          position="relative"
          onClick={() => !isMorningDisabled && onPickHalfDay?.('morning')}
          borderRightWidth="1px"
          borderRightColor="blackAlpha.100"
        >
          <Text
            position="absolute"
            top={2}
            w="full"
            textAlign="center"
            fontSize="9px"
            fontWeight="800"
            color={isMorningDisabled ? 'gray.400' : 'orange.600'}
            _dark={{ color: isMorningDisabled ? 'gray.600' : 'orange.300' }}
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            {t('pooling.booking.timeline.morning')}
          </Text>
        </Box>

        {/* Afternoon zone */}
        <Box
          flex={afternoonHrs}
          bg={afternoonGrad}
          cursor={isAfternoonDisabled ? 'not-allowed' : 'pointer'}
          _hover={
            isAfternoonDisabled ? undefined : { filter: 'brightness(1.05)' }
          }
          opacity={isAfternoonDisabled ? 0.45 : 1}
          position="relative"
          onClick={() => !isAfternoonDisabled && onPickHalfDay?.('afternoon')}
        >
          <Text
            position="absolute"
            top={2}
            w="full"
            textAlign="center"
            fontSize="9px"
            fontWeight="800"
            color={isAfternoonDisabled ? 'gray.400' : 'blue.600'}
            _dark={{ color: isAfternoonDisabled ? 'gray.600' : 'blue.300' }}
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            {t('pooling.booking.timeline.afternoon')}
          </Text>
        </Box>

        {/* Hour markers & Interactive grid */}
        <HStack position="absolute" inset={0} gap={0} pointerEvents="none">
          {hours.map((h) => (
            <Box
              key={h}
              flex={1}
              h="full"
              borderRightWidth="1px"
              borderRightColor="blackAlpha.100"
              _dark={{ borderRightColor: 'whiteAlpha.100' }}
              _last={{ borderRightWidth: 0 }}
            />
          ))}
        </HStack>

        <HStack position="absolute" inset={0} gap={0}>
          {hours.map((h, i) => {
            const avail = hourAvailability?.get(h)
            // Fully blocked: 0 instances available → block interaction + red hatching
            const isFullyBlocked = avail !== undefined && avail.available === 0
            // Partially blocked: some instances available but less than requested → orange hatching only
            const isPartiallyBlocked =
              avail !== undefined &&
              avail.available > 0 &&
              avail.available < requestedQuantity
            const reservedPct = avail
              ? ((avail.total - avail.available) / avail.total) * 100
              : 0

            return (
              <Box
                key={h}
                flex={1}
                h="full"
                position="relative"
                cursor={isFullyBlocked ? 'not-allowed' : 'pointer'}
                onMouseDown={(e) => {
                  if (isFullyBlocked) return
                  e.preventDefault()
                  setDrag({ anchor: i, hover: i })
                }}
                onMouseEnter={() => {
                  if (drag && !isFullyBlocked) setDrag({ ...drag, hover: i })
                }}
                onClick={() => {
                  if (!isDragging && !isFullyBlocked) onChange(h, h + 1)
                }}
              >
                {/* Red hatching: fully blocked (0 units available) */}
                {isFullyBlocked && (
                  <Box
                    position="absolute"
                    inset={0}
                    backgroundImage="repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(239, 68, 68, 0.2) 3px, rgba(239, 68, 68, 0.2) 6px)"
                    pointerEvents="none"
                  />
                )}

                {/* Orange hatching: partial availability (fewer units than requested) */}
                {isPartiallyBlocked && (
                  <Box
                    position="absolute"
                    inset={0}
                    backgroundImage="repeating-linear-gradient(45deg, transparent, transparent 3px, rgba(251, 146, 60, 0.25) 3px, rgba(251, 146, 60, 0.25) 6px)"
                    pointerEvents="none"
                  />
                )}

                <Text
                  position="absolute"
                  bottom={1.5}
                  w="full"
                  textAlign="center"
                  fontSize="9px"
                  fontWeight="800"
                  color={
                    isFullyBlocked
                      ? 'red.400'
                      : isPartiallyBlocked
                        ? 'orange.400'
                        : 'gray.400'
                  }
                  _dark={{
                    color: isFullyBlocked
                      ? 'red.500'
                      : isPartiallyBlocked
                        ? 'orange.500'
                        : 'gray.600',
                  }}
                  pointerEvents="none"
                >
                  {h}h
                </Text>

                {/* Availability bar: red segment proportional to reserved instances */}
                {reservedPct > 0 && (
                  <Box
                    position="absolute"
                    bottom={0}
                    left={0}
                    right={0}
                    h="3px"
                    bg="gray.200"
                    _dark={{ bg: 'gray.600' }}
                    pointerEvents="none"
                  >
                    <Box
                      h="100%"
                      w={`${reservedPct}%`}
                      bg="red.500"
                      _dark={{ bg: 'red.400' }}
                    />
                  </Box>
                )}
              </Box>
            )
          })}
        </HStack>

        {/* Selection Band */}
        <MotionBox
          position="absolute"
          top="26px"
          bottom="26px"
          initial={false}
          animate={{
            left: `${left}%`,
            width: `${width}%`,
          }}
          transition={{
            type: 'spring',
            stiffness: 400,
            damping: 30,
            mass: 0.8,
          }}
          bg={bandBg}
          borderWidth="2px"
          borderColor={bandBorder}
          borderRadius="10px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          pointerEvents="none"
          zIndex={2}
          boxShadow="0 4px 14px -4px rgba(151, 71, 255, 0.3)"
          backdropFilter="blur(2px)"
        >
          <Text
            fontSize="11px"
            fontWeight="800"
            color={bandText}
            whiteSpace="nowrap"
            px={2}
          >
            {periodType === 'day'
              ? t('pooling.booking.timeline.fullDay')
              : selectedHoursCount > 1
                ? `${formatHour(opStart + displayStartIdx)} - ${formatHour(opStart + displayEndIdx)} · ${selectedHoursCount}h`
                : `${formatHour(opStart + displayStartIdx)} - ${formatHour(opStart + displayEndIdx)}`}
          </Text>
        </MotionBox>
      </Flex>

      <HStack gap={2} mt={3} color="gray.500">
        <Icon as={LuInfo} boxSize={3.5} />
        <Text fontSize="xs">{t('pooling.booking.timeline.help')}</Text>
      </HStack>
    </Box>
  )
}
