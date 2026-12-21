import {
  Box,
  Button,
  Center,
  HStack,
  Icon,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuPencil } from 'react-icons/lu'

import {
  OrganizationKind,
  type OrganizationKind as OrganizationKindValue,
  organizationKindKey,
} from '@/domain/network/organizationKind'
import { TerritorySummary } from '@/domain/territory/TerritorySummary'

import type { NetworkTerritoryData } from '../territory/networkTerritoryView'
import { ORGANIZATION_KIND_ICONS } from './networkOrganizationKindView'

type Props = {
  kind: OrganizationKindValue
  network: NetworkTerritoryData
  onEdit: () => void
}

/** The network's kind, the price it sets and — for a local authority — which one it is. */
export const NetworkOrganizationKindDisplay = ({
  kind,
  network,
  onEdit,
}: Props) => {
  const { t } = useTranslation()
  const prefix = 'networks.edit.organizationKind'
  const key = organizationKindKey(kind)

  return (
    <Stack gap="5">
      <HStack align="flex-start" gap="3">
        <Center
          boxSize="10"
          rounded="lg"
          bg="brand.subtle"
          color="brand.fg"
          flexShrink={0}
        >
          <Icon as={ORGANIZATION_KIND_ICONS[kind]} boxSize="5" />
        </Center>
        <Stack gap="0.5" minW={0}>
          <Text fontWeight="semibold">{t(`${prefix}.kinds.${key}.label`)}</Text>
          <Text fontSize="sm" color="fg.muted">
            {t(`${prefix}.kinds.${key}.description`)}
          </Text>
        </Stack>
      </HStack>

      {kind === OrganizationKind.LocalAuthority && (
        <Box borderTopWidth="1px" pt="4">
          <TerritorySummary territory={network} />
        </Box>
      )}

      <Box>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <LuPencil />
          {t(`${prefix}.actions.edit`)}
        </Button>
      </Box>
    </Stack>
  )
}
