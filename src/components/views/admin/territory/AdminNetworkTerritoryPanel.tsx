import { useQuery } from '@apollo/client/react'
import { Badge, Card, HStack, Stack, Table, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { formatPopulation } from '@/domain/territory/population'
import { formatSiret } from '@/domain/territory/siret'
import { TerritorySourceBadge } from '@/domain/territory/TerritorySourceBadge'
import {
  needsPopulationValidation,
  territorySourceStatus,
} from '@/domain/territory/territoryStatus'
import { TerritorySummary } from '@/domain/territory/TerritorySummary'
import {
  AdminNetworkTerritoryPanelDocument,
  CommunityType,
} from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import { AdminValidatePopulationButton } from './AdminValidatePopulationButton'

const BILLABLE_STATUS_COLORS: Record<string, string> = {
  ready: 'green',
  pending_validation: 'orange',
  missing: 'gray',
}

/** The network's territory and its local-authority communities, as an administrator reads them. */
export const useAdminNetworkTerritory = (networkIri: string | undefined) => {
  const { data, loading } = useQuery(AdminNetworkTerritoryPanelDocument, {
    variables: { id: networkIri ?? '' },
    skip: !networkIri,
  })
  const network = data?.admin_itemNetwork
  const communities = useMemo(
    () =>
      network?.circles?.edges
        ?.map((edge) => edge?.node)
        .filter(
          (node): node is NonNullable<typeof node> =>
            node?.type === CommunityType.LocalAuthority ||
            territorySourceStatus(node) !== 'none'
        ) ?? [],
    [network?.circles?.edges]
  )
  const pendingCount =
    (needsPopulationValidation(network) ? 1 : 0) +
    communities.filter((community) => needsPopulationValidation(community))
      .length

  return { network, communities, pendingCount, loading }
}

export const AdminNetworkTerritoryPanel = ({
  networkIri,
  networkName,
}: {
  networkIri: string
  networkName: string
}) => {
  const { t, i18n } = useTranslation()
  const { network, communities } = useAdminNetworkTerritory(networkIri)
  if (!network) return null

  const format = (value: number) => formatPopulation(value, i18n.language)
  const status = network.billablePopulationStatus ?? 'missing'

  return (
    <Stack gap="4">
      <Card.Root>
        <Card.Body>
          <Stack gap="5">
            <Text fontWeight="medium">
              {t('admin:territory.network.title')}
            </Text>
            {territorySourceStatus(network) === 'none' ? (
              <Text color="fg.muted">{t('admin:territory.network.none')}</Text>
            ) : (
              <TerritorySummary territory={network} />
            )}
            {needsPopulationValidation(network) && (
              <HStack>
                <AdminValidatePopulationButton
                  target="network"
                  id={network.id}
                  name={network.territoryName ?? networkName}
                  population={network.territoryPopulation}
                />
              </HStack>
            )}
            <Stack gap="1" borderTopWidth="1px" pt="4">
              <HStack gap="2" wrap="wrap">
                <Text fontSize="sm" color="fg.muted">
                  {t('admin:territory.billable.label')}
                </Text>
                <Badge colorPalette={BILLABLE_STATUS_COLORS[status] ?? 'gray'}>
                  {t(`admin:territory.billable.status.${status}`, {
                    defaultValue: status,
                  })}
                </Badge>
              </HStack>
              {network.billablePopulation != null && (
                <Text fontWeight="semibold" fontVariantNumeric="tabular-nums">
                  {t('territory.population.inhabitants', {
                    count: network.billablePopulation,
                    population: format(network.billablePopulation),
                  })}
                  {network.billablePopulationFromCommunities &&
                    ` · ${t('admin:territory.billable.fromCommunities')}`}
                </Text>
              )}
            </Stack>
          </Stack>
        </Card.Body>
      </Card.Root>

      <Card.Root>
        <Card.Body>
          <Stack gap="4">
            <Text fontWeight="medium">
              {t('admin:territory.communities.title')}
            </Text>
            {communities.length === 0 ? (
              <Text color="fg.muted">
                {t('admin:territory.communities.empty')}
              </Text>
            ) : (
              <Table.ScrollArea>
                <Table.Root size="sm">
                  <Table.Header>
                    <Table.Row>
                      <Table.ColumnHeader>
                        {t('admin:territory.communities.columns.community')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader>
                        {t('admin:territory.communities.columns.territory')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader textAlign="end">
                        {t('admin:territory.communities.columns.population')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader>
                        {t('admin:territory.communities.columns.source')}
                      </Table.ColumnHeader>
                      <Table.ColumnHeader />
                    </Table.Row>
                  </Table.Header>
                  <Table.Body>
                    {communities.map((community) => (
                      <Table.Row key={community.id}>
                        <Table.Cell>
                          <Link
                            to={generatePath(AdminRoutes.CommunityDetail, {
                              slug: community.slug,
                            })}
                          >
                            {community.name}
                          </Link>
                        </Table.Cell>
                        <Table.Cell>
                          <Stack gap="0">
                            <Text>{community.territoryName ?? '—'}</Text>
                            {community.territorySiret && (
                              <Text
                                fontSize="xs"
                                color="fg.muted"
                                fontVariantNumeric="tabular-nums"
                              >
                                {formatSiret(community.territorySiret)}
                              </Text>
                            )}
                          </Stack>
                        </Table.Cell>
                        <Table.Cell
                          textAlign="end"
                          fontVariantNumeric="tabular-nums"
                        >
                          {community.territoryPopulation != null
                            ? format(community.territoryPopulation)
                            : '—'}
                        </Table.Cell>
                        <Table.Cell>
                          <TerritorySourceBadge
                            status={territorySourceStatus(community)}
                          />
                        </Table.Cell>
                        <Table.Cell textAlign="end">
                          {needsPopulationValidation(community) && (
                            <AdminValidatePopulationButton
                              target="circle"
                              id={community.id}
                              name={community.name}
                              population={community.territoryPopulation}
                              size="xs"
                            />
                          )}
                        </Table.Cell>
                      </Table.Row>
                    ))}
                  </Table.Body>
                </Table.Root>
              </Table.ScrollArea>
            )}
          </Stack>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
