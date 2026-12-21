import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react'
import React, { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBan,
  LuCalendar,
  LuCheck,
  LuChevronLeft,
  LuChevronRight,
  LuCircleCheck,
  LuPencil,
  LuTriangleAlert,
} from 'react-icons/lu'

import {
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
} from '@/components/ui/dialog'

import { ConflictFrise } from './ConflictFrise'
import type { OccurrenceState } from './conflictTypes'

interface Props {
  isOpen: boolean
  onClose: () => void
  conflicts: OccurrenceState[]
  totalConflictsWhenOpened: number
  totalOccurrences: number
  startIdx?: number
  requestedQuantity: number
  totalUnits: number
  hourAvailability: Map<
    string,
    Map<number, { available: number; total: number }>
  >
  operatingStart: number
  operatingEnd: number
  onResolve: (
    dateKey: string,
    startTime: string,
    endTime: string,
    qty: number
  ) => void
  onSkip: (dateKey: string) => void
  /** When set, opens directly on this resolved occurrence for re-editing (bypasses allClear state). */
  reEditOccurrence?: OccurrenceState | null
}

function formatDateLong(dateKey: string, language: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(language, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function parseHour(dateStr: string, fallback: number): number {
  const t = dateStr.split('T')[1]
  if (!t) return fallback
  return parseInt(t.split(':')[0], 10)
}

function parseHourFromTime(timeStr: string): number {
  return parseInt(timeStr.split(':')[0], 10)
}

export const RecurringConflictsDialog = ({
  isOpen,
  onClose,
  conflicts,
  totalConflictsWhenOpened,
  totalOccurrences: _totalOccurrences,
  startIdx = 0,
  requestedQuantity,
  totalUnits,
  hourAvailability,
  operatingStart,
  operatingEnd,
  onResolve,
  onSkip,
  reEditOccurrence,
}: Props) => {
  const { t, i18n } = useTranslation()
  const [currentIdx, setCurrentIdx] = useState(0)
  const initialTotalRef = useRef(totalConflictsWhenOpened)

  useEffect(() => {
    if (isOpen) {
      initialTotalRef.current = Math.max(
        totalConflictsWhenOpened,
        conflicts.length
      )
      setCurrentIdx(Math.min(startIdx, Math.max(0, conflicts.length - 1)))
    }
  }, [isOpen])

  useEffect(() => {
    if (conflicts.length > 0 && currentIdx >= conflicts.length) {
      setCurrentIdx(conflicts.length - 1)
    }
  }, [conflicts.length, currentIdx])

  const total = initialTotalRef.current
  const resolvedCount = total - conflicts.length
  const progressPct = total > 0 ? (resolvedCount / total) * 100 : 100
  const isReEditMode = !!(reEditOccurrence && conflicts.length === 0)
  const allClear = conflicts.length === 0 && !isReEditMode
  const current = isReEditMode
    ? reEditOccurrence!
    : conflicts[Math.min(currentIdx, Math.max(0, conflicts.length - 1))]

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={(e) => {
        if (!e.open) onClose()
      }}
      placement="center"
      size="lg"
    >
      <DialogContent>
        <DialogHeader>
          <HStack gap={2.5}>
            <Box style={{ color: '#F6AD55' }}>
              <LuCalendar size={17} />
            </Box>
            <DialogTitle fontSize="md">
              {t('pooling.booking.recurrence.conflicts.title')}
            </DialogTitle>
          </HStack>
        </DialogHeader>
        <DialogCloseTrigger />

        <DialogBody>
          <VStack align="stretch" gap={4}>
            {/* Progress bar */}
            <VStack align="stretch" gap={1}>
              <Box
                bg="bg.emphasized"
                borderRadius="full"
                h="5px"
                overflow="hidden"
              >
                <Box
                  h="full"
                  borderRadius="full"
                  w={`${progressPct}%`}
                  style={{
                    background: allClear ? '#48BB78' : '#F6AD55',
                    transition: 'width 0.3s ease',
                  }}
                />
              </Box>
              <HStack justify="space-between">
                <Text fontSize="xs" color="fg.muted">
                  {allClear
                    ? t('pooling.booking.recurrence.conflicts.allClear')
                    : t('pooling.booking.recurrence.conflicts.conflictCount', {
                        count: conflicts.length,
                        total,
                      })}
                </Text>
                <Text fontSize="xs" color="fg.muted">
                  {t('pooling.booking.recurrence.conflicts.progress', {
                    resolved: resolvedCount,
                    total,
                  })}
                </Text>
              </HStack>
            </VStack>

            {allClear ? (
              /* Success */
              <VStack gap={4} py={8} align="center">
                <Box style={{ color: '#48BB78' }}>
                  <LuCircleCheck size={52} />
                </Box>
                <VStack gap={1} textAlign="center">
                  <Text fontSize="lg" fontWeight="bold">
                    {t('pooling.booking.recurrence.conflicts.successTitle')}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {t('pooling.booking.recurrence.conflicts.successSub')}
                  </Text>
                </VStack>
                <Button
                  onClick={onClose}
                  style={{
                    background: '#48BB78',
                    color: '#06220f',
                    border: 'none',
                  }}
                  fontWeight="bold"
                >
                  <LuCheck />
                  {t('pooling.booking.recurrence.conflicts.done')}
                </Button>
              </VStack>
            ) : current ? (
              /* Current conflict */
              <VStack align="stretch" gap={3}>
                {/* Date + status header */}
                <HStack
                  gap={2.5}
                  px={4}
                  py={3}
                  borderRadius="xl"
                  style={
                    isReEditMode
                      ? {
                          background: 'rgba(72, 187, 120, 0.08)',
                          border: '1px solid rgba(72, 187, 120, 0.3)',
                        }
                      : current.status === 'blocked'
                        ? {
                            background: 'rgba(242, 102, 75, 0.08)',
                            border: '1px solid rgba(242, 102, 75, 0.25)',
                          }
                        : {
                            background: 'rgba(246, 173, 85, 0.08)',
                            border: '1px solid rgba(246, 173, 85, 0.25)',
                          }
                  }
                >
                  <Box
                    flexShrink={0}
                    style={{
                      color: isReEditMode
                        ? '#48BB78'
                        : current.status === 'blocked'
                          ? '#F2664B'
                          : '#F6AD55',
                    }}
                  >
                    {isReEditMode ? (
                      <LuPencil size={17} />
                    ) : current.status === 'blocked' ? (
                      <LuBan size={17} />
                    ) : (
                      <LuTriangleAlert size={17} />
                    )}
                  </Box>
                  <VStack align="start" gap={0} flex={1}>
                    <Text
                      fontWeight="bold"
                      fontSize="sm"
                      textTransform="capitalize"
                    >
                      {formatDateLong(current.dateKey, i18n.language)}
                    </Text>
                    <Text fontSize="xs" color="fg.muted">
                      {t('pooling.booking.recurrence.conflicts.requestedSlot', {
                        start: `${String(parseHour(current.startDate, operatingStart)).padStart(2, '0')}h`,
                        end: `${String(parseHour(current.endDate, operatingEnd)).padStart(2, '0')}h`,
                      })}
                    </Text>
                  </VStack>
                </HStack>

                {/* Hint */}
                <Text fontSize="sm" color="fg.muted" lineHeight={1.6}>
                  {isReEditMode
                    ? t('pooling.booking.recurrence.conflicts.reEditHint')
                    : current.status === 'blocked'
                      ? t('pooling.booking.recurrence.conflicts.blockedHint')
                      : t('pooling.booking.recurrence.conflicts.partialHint')}
                </Text>

                {/* Frise */}
                <ConflictFrise
                  key={current.dateKey}
                  hourAvailability={hourAvailability.get(current.dateKey)}
                  operatingStart={operatingStart}
                  operatingEnd={operatingEnd}
                  initialStartHour={
                    current.resolution?.startTime
                      ? parseHourFromTime(current.resolution.startTime)
                      : parseHour(current.startDate, operatingStart)
                  }
                  initialEndHour={
                    current.resolution?.endTime
                      ? parseHourFromTime(current.resolution.endTime)
                      : parseHour(current.endDate, operatingEnd)
                  }
                  requestedQuantity={requestedQuantity}
                  totalUnits={totalUnits}
                  onResolve={(startTime, endTime, qty) => {
                    onResolve(current.dateKey, startTime, endTime, qty)
                    if (isReEditMode) onClose()
                  }}
                  onSkip={() => {
                    onSkip(current.dateKey)
                    if (isReEditMode) onClose()
                  }}
                />
              </VStack>
            ) : null}
          </VStack>
        </DialogBody>

        {!allClear && conflicts.length > 1 && (
          <DialogFooter>
            <HStack w="full" justify="space-between">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIdx <= 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              >
                <LuChevronLeft />
                {t('pooling.booking.recurrence.conflicts.previous')}
              </Button>
              <Text fontSize="xs" color="fg.muted">
                {t('pooling.booking.recurrence.conflicts.conflictN', {
                  n: currentIdx + 1,
                  total: conflicts.length,
                })}
              </Text>
              <Button
                variant="outline"
                size="sm"
                disabled={currentIdx >= conflicts.length - 1}
                onClick={() =>
                  setCurrentIdx((i) => Math.min(conflicts.length - 1, i + 1))
                }
              >
                {t('pooling.booking.recurrence.conflicts.next')}
                <LuChevronRight />
              </Button>
            </HStack>
          </DialogFooter>
        )}
      </DialogContent>
    </DialogRoot>
  )
}
