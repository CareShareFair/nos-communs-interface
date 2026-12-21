import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'

export interface QuantityLimitsFieldsProps {
  minQuantity: number | null
  maxQuantity: number | null
  onMinQuantityChange: (value: number | null) => void
  onMaxQuantityChange: (value: number | null) => void
}

export const QuantityLimitsFields = ({
  minQuantity,
  maxQuantity,
  onMinQuantityChange,
  onMaxQuantityChange,
}: QuantityLimitsFieldsProps) => {
  const { t } = useTranslation()

  return (
    <VStack gap={4} align="stretch">
      <Box>
        <HStack gap={3}>
          <Box flex={1}>
            <Text fontSize="xs" color="fg.muted" mb={1}>
              {t('pooling.form.conditions.groups.limits.quantityMin')}
            </Text>
            <NumberInputRoot
              value={minQuantity !== null ? String(minQuantity) : ''}
              onValueChange={(v) =>
                onMinQuantityChange(v.value ? Number(v.value) : null)
              }
            >
              <NumberInputField placeholder="–" />
            </NumberInputRoot>
          </Box>
          <Box flex={1}>
            <Text fontSize="xs" color="fg.muted" mb={1}>
              {t('pooling.form.conditions.groups.limits.quantityMax')}
            </Text>
            <NumberInputRoot
              value={maxQuantity !== null ? String(maxQuantity) : ''}
              onValueChange={(v) =>
                onMaxQuantityChange(v.value ? Number(v.value) : null)
              }
            >
              <NumberInputField placeholder="–" />
            </NumberInputRoot>
          </Box>
        </HStack>
        <Text fontSize="xs" color="fg.muted" mt={2}>
          {t('pooling.form.conditions.groups.limits.quantityHint')}
        </Text>
      </Box>
    </VStack>
  )
}
