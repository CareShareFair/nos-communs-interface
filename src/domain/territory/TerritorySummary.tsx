import { HStack, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { formatPopulation } from './population'
import { formatSiret } from './siret'
import { TerritorySourceBadge } from './TerritorySourceBadge'
import { type TerritoryFields, territorySourceStatus } from './territoryStatus'

const Item = ({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) => (
  <Stack gap="0.5" minW={0}>
    <Text fontSize="xs" color="fg.muted" textTransform="uppercase">
      {label}
    </Text>
    <Text fontWeight="medium" fontVariantNumeric="tabular-nums">
      {children}
    </Text>
  </Stack>
)

/** A territory as stored: name, SIRET, population and where the population comes from. */
export const TerritorySummary = ({
  territory,
}: {
  territory: TerritoryFields
}) => {
  const { t, i18n } = useTranslation()
  const status = territorySourceStatus(territory)
  const population = territory.territoryPopulation

  return (
    <Stack gap="4">
      <HStack gap="2" wrap="wrap">
        <Text textStyle="lg" fontWeight="semibold">
          {territory.territoryName ?? t('territory.summary.unnamed')}
        </Text>
        <TerritorySourceBadge status={status} />
      </HStack>
      <SimpleGrid columns={{ base: 1, sm: 2 }} gap="4">
        <Item label={t('territory.summary.siret')}>
          {territory.territorySiret
            ? formatSiret(territory.territorySiret)
            : t('territory.summary.noSiret')}
        </Item>
        <Item label={t('territory.summary.population')}>
          {population != null
            ? t('territory.population.inhabitants', {
                count: population,
                population: formatPopulation(population, i18n.language),
              })
            : status === 'awaiting'
              ? t('territory.summary.populationAwaiting')
              : t('territory.population.notProvided')}
        </Item>
      </SimpleGrid>
    </Stack>
  )
}
