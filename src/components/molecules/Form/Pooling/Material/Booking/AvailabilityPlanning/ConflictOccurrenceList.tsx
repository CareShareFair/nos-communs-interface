import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuArrowRight,
  LuBan,
  LuChevronRight,
  LuCircleCheck,
  LuEyeOff,
  LuPencil,
  LuTriangleAlert,
} from 'react-icons/lu'

import type { OccurrenceState, OccurrenceStatus } from './conflictTypes'

interface Props {
  occurrences: OccurrenceState[]
  onOpenDialogAt: (dateKey: string) => void
  onSkip: (dateKey: string) => void
}

const STATUS_CONFIG: Record<
  OccurrenceStatus,
  {
    borderColor: string
    iconColor: string
    label: string
    Icon: React.ElementType
  }
> = {
  ok: {
    borderColor: 'rgba(72, 187, 120, 0.4)',
    iconColor: '#48BB78',
    label: 'Disponible',
    Icon: LuCircleCheck,
  },
  partial: {
    borderColor: '#F6AD55',
    iconColor: '#F6AD55',
    label: 'Partiel',
    Icon: LuTriangleAlert,
  },
  blocked: {
    borderColor: '#F2664B',
    iconColor: '#F2664B',
    label: 'Indisponible',
    Icon: LuBan,
  },
  resolved: {
    borderColor: '#48BB78',
    iconColor: '#48BB78',
    label: 'Réglé',
    Icon: LuCircleCheck,
  },
  skipped: {
    borderColor: 'rgba(107, 118, 137, 0.5)',
    iconColor: '#6B7689',
    label: 'Ignorée',
    Icon: LuEyeOff,
  },
}

function formatDateShort(dateKey: string, language: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(language, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  })
}

function parseHourFromDate(dateStr: string, fallback: number): number {
  const timePart = dateStr.split('T')[1]
  if (!timePart) return fallback
  return parseInt(timePart.split(':')[0], 10)
}

function hourFromTimeStr(timeStr: string): string {
  return timeStr.split(':')[0].padStart(2, '0')
}

export const ConflictOccurrenceList = ({
  occurrences,
  onOpenDialogAt,
  onSkip,
}: Props) => {
  const { i18n } = useTranslation()

  const conflictRows = occurrences.filter(
    (o) => o.isConflict || o.status === 'resolved' || o.status === 'skipped'
  )

  if (conflictRows.length === 0) return null

  return (
    <VStack align="stretch" gap={1.5}>
      {conflictRows.map((o) => {
        const cfg = STATUS_CONFIG[o.status]
        const Icon = cfg.Icon
        const startH = parseHourFromDate(o.startDate, 9)
        const endH = parseHourFromDate(o.endDate, 11)
        const isActionable = o.isConflict || o.status === 'resolved'
        const hasTimeResolution =
          o.status === 'resolved' &&
          o.resolution?.startTime &&
          o.resolution?.endTime
        const hasQuantityResolution =
          o.status === 'resolved' &&
          o.resolution?.quantity != null &&
          !hasTimeResolution

        return (
          <Box
            key={o.dateKey}
            borderRadius="lg"
            bg="bg.panel"
            borderWidth="1px"
            overflow="hidden"
            borderLeftWidth="3px"
            style={{ borderLeftColor: cfg.borderColor }}
            opacity={o.status === 'skipped' ? 0.65 : 1}
          >
            <HStack
              gap={3}
              px={3}
              py={2.5}
              cursor={isActionable ? 'pointer' : 'default'}
              _hover={isActionable ? { bg: 'bg.emphasized/30' } : {}}
              onClick={
                isActionable ? () => onOpenDialogAt(o.dateKey) : undefined
              }
            >
              {/* Status icon */}
              <Box flexShrink={0} style={{ color: cfg.iconColor }}>
                <Icon size={16} />
              </Box>

              {/* Date */}
              <Text fontSize="sm" fontWeight="bold" minW="110px" flexShrink={0}>
                {formatDateShort(o.dateKey, i18n.language)}
              </Text>

              {/* Time slot — original (struck through if resolved) + resolved time */}
              {hasTimeResolution ? (
                <HStack gap={1.5} flexShrink={0} flexWrap="nowrap">
                  <Text
                    fontSize="sm"
                    color="fg.muted"
                    textDecoration="line-through"
                  >
                    {String(startH).padStart(2, '0')}h–
                    {String(endH).padStart(2, '0')}h
                  </Text>
                  <Box color="fg.muted" lineHeight={0}>
                    <LuArrowRight size={12} />
                  </Box>
                  <Text fontSize="sm" color="green.600" fontWeight="semibold">
                    {hourFromTimeStr(o.resolution!.startTime!)}h–
                    {hourFromTimeStr(o.resolution!.endTime!)}h
                  </Text>
                </HStack>
              ) : (
                <Text
                  fontSize="sm"
                  color="fg.muted"
                  flexShrink={0}
                  textDecoration={
                    o.status === 'skipped' ? 'line-through' : undefined
                  }
                >
                  {String(startH).padStart(2, '0')}h–
                  {String(endH).padStart(2, '0')}h
                  {hasQuantityResolution && (
                    <Text
                      as="span"
                      color="green.600"
                      fontWeight="semibold"
                      ml={1}
                    >
                      (×{o.resolution!.quantity})
                    </Text>
                  )}
                </Text>
              )}

              {/* Badge */}
              <Box ml="auto" flexShrink={0}>
                <Box
                  as="span"
                  fontSize="xs"
                  fontWeight="bold"
                  px={2.5}
                  py={0.5}
                  borderRadius="full"
                  style={
                    o.status === 'resolved'
                      ? { background: '#48BB78', color: '#06220f' }
                      : o.status === 'partial'
                        ? {
                            background: 'rgba(246, 173, 85, 0.2)',
                            color: '#F6AD55',
                          }
                        : o.status === 'blocked'
                          ? {
                              background: 'rgba(242, 102, 75, 0.2)',
                              color: '#F2664B',
                            }
                          : {
                              background: 'rgba(107, 118, 137, 0.2)',
                              color: '#6B7689',
                            }
                  }
                >
                  {cfg.label}
                </Box>
              </Box>

              {/* Edit icon for resolved, chevron for unresolved conflicts */}
              {isActionable && (
                <Box color="fg.muted" flexShrink={0}>
                  {o.status === 'resolved' ? (
                    <LuPencil size={13} />
                  ) : (
                    <LuChevronRight size={15} />
                  )}
                </Box>
              )}
            </HStack>
          </Box>
        )
      })}
    </VStack>
  )
}
