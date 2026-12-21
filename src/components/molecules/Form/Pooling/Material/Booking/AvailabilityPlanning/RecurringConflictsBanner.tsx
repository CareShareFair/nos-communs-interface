import { Box, Button, HStack, Text, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCircleCheck, LuEyeOff, LuTriangleAlert } from 'react-icons/lu'

interface Props {
  conflictCount: number
  totalOccurrences: number
  onOpenDialog: () => void
  onSkipAll: () => void
}

export const RecurringConflictsBanner = ({
  conflictCount,
  totalOccurrences,
  onOpenDialog,
  onSkipAll,
}: Props) => {
  const { t } = useTranslation()
  const allClear = conflictCount === 0

  if (totalOccurrences === 0) return null

  if (allClear) {
    return (
      <Box
        px={4}
        py={3}
        borderRadius="xl"
        style={{
          background: 'rgba(72, 187, 120, 0.1)',
          border: '1px solid rgba(72, 187, 120, 0.38)',
        }}
      >
        <HStack gap={3}>
          <Box color="green.500" flexShrink={0}>
            <LuCircleCheck size={20} />
          </Box>
          <VStack align="start" gap={0}>
            <Text fontSize="sm" fontWeight="bold">
              {t('pooling.booking.recurrence.conflicts.allClear')}
            </Text>
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.booking.recurrence.conflicts.allClearSub', {
                count: totalOccurrences,
              })}
            </Text>
          </VStack>
        </HStack>
      </Box>
    )
  }

  return (
    <Box
      px={4}
      py={3}
      borderRadius="xl"
      style={{
        background: 'rgba(246, 173, 85, 0.1)',
        border: '1px solid rgba(246, 173, 85, 0.38)',
      }}
    >
      <HStack gap={3} flexWrap="wrap">
        <Box flexShrink={0} style={{ color: '#F6AD55' }}>
          <LuTriangleAlert size={20} />
        </Box>
        <VStack align="start" gap={0} flex={1} minW="160px">
          <Text fontSize="sm" fontWeight="bold">
            {t('pooling.booking.recurrence.conflicts.conflictCount', {
              count: conflictCount,
              total: totalOccurrences,
            })}
          </Text>
          <Text fontSize="xs" color="fg.muted">
            {t('pooling.booking.recurrence.conflicts.conflictSub')}
          </Text>
        </VStack>
        <HStack gap={2} flexShrink={0}>
          <Button
            size="sm"
            onClick={onOpenDialog}
            style={{
              background: '#F6AD55',
              color: '#2a1a05',
              border: 'none',
              fontWeight: 700,
            }}
            _hover={{ filter: 'brightness(1.08)' }}
          >
            {t('pooling.booking.recurrence.conflicts.resolve')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onSkipAll}
            color="fg.muted"
          >
            <LuEyeOff size={13} />
            {t('pooling.booking.recurrence.conflicts.skipAll')}
          </Button>
        </HStack>
      </HStack>
    </Box>
  )
}
