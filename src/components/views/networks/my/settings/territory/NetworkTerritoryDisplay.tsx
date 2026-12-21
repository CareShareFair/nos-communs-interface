import { Box, Button, HStack, Stack, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo, LuPencil, LuPlus, LuUsers } from 'react-icons/lu'

import { formatPopulation } from '@/domain/territory/population'
import { territorySourceStatus } from '@/domain/territory/territoryStatus'
import { TerritorySummary } from '@/domain/territory/TerritorySummary'

import {
  billablePopulationView,
  type NetworkTerritoryData,
} from './networkTerritoryView'

type Props = {
  network: NetworkTerritoryData
  onEdit: () => void
}

const Note = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <HStack
    align="flex-start"
    gap="3"
    p="3"
    rounded="lg"
    bg="bg.muted"
    fontSize="sm"
  >
    <Box pt="0.5" flexShrink={0} color="fg.muted" aria-hidden>
      {icon}
    </Box>
    <Text>{children}</Text>
  </HStack>
)

/** The network's local authority as stored, and the population its licence is billed on. */
export const NetworkTerritoryDisplay = ({ network, onEdit }: Props) => {
  const { t, i18n } = useTranslation()
  const prefix = 'networks.edit.territory'
  const status = territorySourceStatus(network)
  const billable = billablePopulationView(network)
  const format = (value: number) => formatPopulation(value, i18n.language)

  return (
    <Stack gap="5">
      {status === 'none' ? (
        <Stack gap="3" align="flex-start">
          <Text color="fg.muted">{t(`${prefix}.empty`)}</Text>
          <Button variant="outline" onClick={onEdit}>
            <LuPlus />
            {t(`${prefix}.actions.set`)}
          </Button>
        </Stack>
      ) : (
        <Stack gap="4">
          <TerritorySummary territory={network} />
          <Box>
            <Button variant="outline" size="sm" onClick={onEdit}>
              <LuPencil />
              {t(`${prefix}.actions.edit`)}
            </Button>
          </Box>
        </Stack>
      )}

      {status === 'declaredPending' && (
        <Note icon={<LuInfo />}>{t(`${prefix}.declaredPending`)}</Note>
      )}
      {billable.kind === 'awaiting' && (
        <Note icon={<LuInfo />}>{t(`${prefix}.awaiting`)}</Note>
      )}

      {billable.kind === 'ready' && (
        <Stack gap="2" borderTopWidth="1px" pt="4">
          <Text fontSize="xs" color="fg.muted" textTransform="uppercase">
            {t(`${prefix}.billable.label`)}
          </Text>
          <Text
            textStyle="xl"
            fontWeight="semibold"
            fontVariantNumeric="tabular-nums"
          >
            {t('territory.population.inhabitants', {
              count: billable.population,
              population: format(billable.population),
            })}
          </Text>
          {billable.fromCommunities && (
            <Note icon={<LuUsers />}>
              {t(`${prefix}.billable.fromCommunities`, {
                count: billable.population,
                population: format(billable.population),
              })}
            </Note>
          )}
        </Stack>
      )}
      {billable.kind === 'pending' && status !== 'declaredPending' && (
        <Note icon={<LuInfo />}>{t(`${prefix}.billable.pending`)}</Note>
      )}
    </Stack>
  )
}
