import { Badge, Flex, HStack, Table, Text, VStack } from '@chakra-ui/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

import { useColorModeValue } from '@/components/ui/color-mode'
import {
  GetUserNetworksQueryVariables,
  NetworkMembershipsTable__NetworkFragment,
} from '@/graphql/api/generated'

import { NetworkLogo } from '../../User/Network/NetworkLogo'
import { NetworkMyNetworksActionsMenu } from './NetworkMyNetworksActionsMenu'

export const NetworkMembershipsTable = ({
  networks,
  variables,
}: {
  networks: NetworkMembershipsTable__NetworkFragment[]
  variables: GetUserNetworksQueryVariables
}) => {
  const { t } = useTranslation()
  const tableBgColor = useColorModeValue('gray.50', 'gray.800')

  const isNetworkDisabled = (
    network: NetworkMembershipsTable__NetworkFragment
  ) => {
    return network.deletedAt != null
  }

  return (
    networks.length > 0 && (
      <Table.Root w="100%" my={25} borderRadius={'2xl'} striped size="sm">
        <Table.Header>
          <Table.Row>
            {(['name', 'status'] as const).map((item) => (
              <Table.ColumnHeader key={item} p={4} bgColor={tableBgColor}>
                {t(`networks.my_networks.index.table.${item}`)}
              </Table.ColumnHeader>
            ))}
            <Table.ColumnHeader p={4} bgColor={tableBgColor} textAlign="right">
              {t('networks.my_networks.index.table.actions.label')}
            </Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {networks.map((network) => {
            const isDisabled = isNetworkDisabled(network)

            return (
              <Table.Row key={`network-${network.id}`}>
                <Table.Cell>
                  <Flex alignItems="center" gap={3}>
                    <NetworkLogo
                      network={network}
                      alt={`${t(
                        'networks.my_networks.index.table.logo'
                      )} ${network.name}`}
                    />
                    <VStack>{network.name}</VStack>
                  </Flex>
                </Table.Cell>
                <Table.Cell>
                  {isDisabled ? (
                    <Badge size="sm" colorPalette="orange" variant="surface">
                      {t('networks.card.disabledRibbon')}
                    </Badge>
                  ) : (
                    <Text fontSize="sm" color="fg.muted">
                      {t('networks.my_networks.index.table.statusActive')}
                    </Text>
                  )}
                </Table.Cell>
                <Table.Cell textAlign="right">
                  <NetworkMyNetworksActionsMenu
                    network={network}
                    variables={variables}
                  />
                </Table.Cell>
              </Table.Row>
            )
          })}
        </Table.Body>
      </Table.Root>
    )
  )
}
