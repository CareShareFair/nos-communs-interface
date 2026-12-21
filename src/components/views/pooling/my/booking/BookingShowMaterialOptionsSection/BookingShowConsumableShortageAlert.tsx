import { Alert, Box, Stack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import type { OwnerConsumableShortageLine } from './ownerConsumableShortageLines'

type Props = { lines: OwnerConsumableShortageLine[] }

export const BookingShowConsumableShortageAlert = ({ lines }: Props) => {
  const { t } = useTranslation()
  if (lines.length === 0) {
    return null
  }
  return (
    <Alert.Root status="warning" borderRadius="lg" mb={4}>
      <Box flex="1" minW={0}>
        <Alert.Title fontWeight="semibold">
          {t('pooling.booking.addons.consumableShortage.title')}
        </Alert.Title>
        <Alert.Description>
          <VStack align="stretch" gap={3} mt={2}>
            <Text fontSize="sm" color="fg.muted">
              {t('pooling.booking.addons.consumableShortage.intro')}
            </Text>
            <Stack gap={3} align="stretch">
              {lines.map((row) => (
                <Box key={row.rowKey}>
                  <Text fontSize="sm" fontWeight="semibold">
                    {row.title}
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {t('pooling.booking.addons.consumableShortage.lineBody', {
                      projectedStock: row.stock - row.reserved,
                      restock: row.restock,
                    })}
                  </Text>
                </Box>
              ))}
            </Stack>
          </VStack>
        </Alert.Description>
      </Box>
    </Alert.Root>
  )
}
