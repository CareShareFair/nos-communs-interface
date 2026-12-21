import { Box, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { StepperInput } from '@/components/ui/stepper-input'

export interface QuantitySelectorProps {
  quantity: number | null
  minQuantity?: number
  maxQuantity: number
  availableInstanceCount?: number
  userMaxQuantityLimit?: number | null
  quantityLimitError?: string | null
  loading: boolean
  showPartialAvailabilityUi: boolean
  minEffectiveInstanceCount: number
  onValueChange: (details: { value: string; valueAsNumber: number }) => void
}

export const QuantitySelector = ({
  quantity,
  minQuantity = 1,
  maxQuantity,
  availableInstanceCount,
  userMaxQuantityLimit,
  quantityLimitError,
  loading,
  showPartialAvailabilityUi,
  minEffectiveInstanceCount,
  onValueChange,
}: QuantitySelectorProps) => {
  const { t } = useTranslation()

  return (
    <Box
      bg="white"
      _dark={{
        bg: 'gray.900',
        ...((showPartialAvailabilityUi || quantityLimitError) && {
          borderColor: 'red.500',
        }),
      }}
      borderRadius="xl"
      p={4}
      borderWidth="1px"
      borderColor={
        showPartialAvailabilityUi || quantityLimitError ? 'red.400' : undefined
      }
    >
      <VStack align="stretch" gap={3}>
        <HStack justify="space-between" align="center">
          <Text fontSize="sm" fontWeight="medium">
            {t('pooling.show.booking.quantity.label')}
          </Text>
          {availableInstanceCount != null && (
            <Text fontSize="xs" color="fg.muted">
              {t('pooling.show.booking.quantity.available', {
                count: availableInstanceCount,
              })}
              {userMaxQuantityLimit != null && (
                <>
                  {' '}
                  {t('pooling.show.booking.quantity.userMaxPerPerson', {
                    count: userMaxQuantityLimit,
                  })}
                </>
              )}
            </Text>
          )}
        </HStack>
        <StepperInput
          min={minQuantity}
          max={maxQuantity}
          value={String(quantity ?? 1)}
          onValueChange={onValueChange}
          disabled={loading}
          aria-label={t('pooling.show.booking.quantity.aria')}
          invalid={showPartialAvailabilityUi || !!quantityLimitError}
        />
        {quantityLimitError && (
          <Text fontSize="xs" color="red.500" _dark={{ color: 'red.400' }}>
            {quantityLimitError}
          </Text>
        )}
        {!quantityLimitError && showPartialAvailabilityUi && (
          <Text fontSize="xs" color="red.500" _dark={{ color: 'red.400' }}>
            {t('pooling.show.booking.quantity.maxAvailableWarning', {
              count: minEffectiveInstanceCount,
            })}
          </Text>
        )}
      </VStack>
    </Box>
  )
}
