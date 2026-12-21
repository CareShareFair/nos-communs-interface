import { Box, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { FleetMaintenanceGroupCard } from './FleetMaintenanceGroupCard'
import type { FleetMaintenanceGroupParsed } from './fleetSectionModel'

type Props = {
  groups: FleetMaintenanceGroupParsed[]
  placeholderImage: string
  placeholderBackdrop: string
}

export const FleetMaintenanceListSection = ({
  groups,
  placeholderImage,
  placeholderBackdrop,
}: Props) => {
  const { t } = useTranslation()
  if (groups.length === 0) {
    return null
  }
  return (
    <Box>
      <Text fontWeight="medium" mb={2}>
        {t('communities.dashboard.fleet.maintenanceTitle')}
      </Text>
      <Stack gap={3}>
        {groups.map((g) => (
          <FleetMaintenanceGroupCard
            key={g.materialId}
            group={g}
            placeholderImage={placeholderImage}
            placeholderBackdrop={placeholderBackdrop}
          />
        ))}
      </Stack>
    </Box>
  )
}
