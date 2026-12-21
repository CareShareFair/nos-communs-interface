import { Box, HStack, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPackagePlus } from 'react-icons/lu'

import { FleetOptionStockAlertRow } from './FleetOptionStockAlertRow'
import type { FleetOptionStockAlertParsed } from './fleetSectionModel'

type Props = {
  alerts: FleetOptionStockAlertParsed[]
  placeholderImage: string
  placeholderBackdrop: string
  onOpenStock: (row: FleetOptionStockAlertParsed) => void
}

export const FleetOptionAlertsSection = ({
  alerts,
  placeholderImage,
  placeholderBackdrop,
  onOpenStock,
}: Props) => {
  const { t } = useTranslation()
  if (alerts.length === 0) {
    return null
  }
  return (
    <Box>
      <HStack gap={2} mb={2} align="center">
        <Box as="span" display="inline-flex" flexShrink={0} lineHeight={0}>
          <LuPackagePlus size={18} aria-hidden />
        </Box>
        <Text fontWeight="medium">
          {t('communities.dashboard.fleet.optionsTitle')}
        </Text>
      </HStack>
      <Stack gap={3}>
        {alerts.map((row) => (
          <FleetOptionStockAlertRow
            key={row.materialOptionId}
            row={row}
            placeholderImage={placeholderImage}
            placeholderBackdrop={placeholderBackdrop}
            onOpenStock={onOpenStock}
          />
        ))}
      </Stack>
    </Box>
  )
}
