import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'

export interface DurationLimitsFieldsProps {
  minDuration: number | null
  maxDuration: number | null
  onMinDurationChange: (value: number | null) => void
  onMaxDurationChange: (value: number | null) => void
}

export const DurationLimitsFields = ({
  minDuration,
  maxDuration,
  onMinDurationChange,
  onMaxDurationChange,
}: DurationLimitsFieldsProps) => {
  const { t } = useTranslation()

  return (
    <VStack gap={4} align="stretch">
      <Box>
        <HStack gap={3}>
          <Box flex={1}>
            <Text fontSize="xs" color="fg.muted" mb={1}>
              {t('pooling.form.conditions.groups.limits.durationMin')}
            </Text>
            <NumberInputRoot
              value={minDuration !== null ? String(minDuration) : ''}
              onValueChange={(v) =>
                onMinDurationChange(v.value ? Number(v.value) : null)
              }
            >
              <NumberInputField placeholder="–" />
            </NumberInputRoot>
          </Box>
          <Box flex={1}>
            <Text fontSize="xs" color="fg.muted" mb={1}>
              {t('pooling.form.conditions.groups.limits.durationMax')}
            </Text>
            <NumberInputRoot
              value={maxDuration !== null ? String(maxDuration) : ''}
              onValueChange={(v) =>
                onMaxDurationChange(v.value ? Number(v.value) : null)
              }
            >
              <NumberInputField placeholder="–" />
            </NumberInputRoot>
          </Box>
        </HStack>
        <Text fontSize="xs" color="fg.muted" mt={2}>
          {t('pooling.form.conditions.groups.limits.durationHint')}
        </Text>
      </Box>
    </VStack>
  )
}
