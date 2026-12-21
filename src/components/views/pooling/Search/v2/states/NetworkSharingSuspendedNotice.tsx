import { useQuery } from '@apollo/client/react'
import { HStack, Text } from '@chakra-ui/react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuInfo } from 'react-icons/lu'

import { SearchContextBar_CircleNetworksDocument } from '@/graphql/api/generated'
import { suspendedSharingNetworks } from '@/licensing/licenceExpiry'

/**
 * A discreet line above the results when a network of one of my communities stopped sharing
 * (its licence is cut off): the other communities' materials are missing from the search,
 * and the member should know why rather than think there is nothing. Reads the query the
 * "where" options already run, so it costs nothing.
 */
export const NetworkSharingSuspendedNotice = () => {
  const { t } = useTranslation()
  const { data } = useQuery(SearchContextBar_CircleNetworksDocument, {
    fetchPolicy: 'cache-first',
  })

  const suspended = useMemo(
    () =>
      suspendedSharingNetworks(
        (data?.currentUser?.circleMemberships?.edges ?? []).flatMap(
          (edge) =>
            edge?.node?.circle.networks?.edges?.map(
              (network) => network?.node
            ) ?? []
        )
      ),
    [data]
  )

  if (suspended.length === 0) return null

  return (
    <HStack
      align="flex-start"
      gap="2"
      px="3"
      py="2"
      mb="3"
      rounded="md"
      bg="bg.muted"
      color="fg.muted"
      fontSize="sm"
      role="note"
    >
      <LuInfo style={{ flexShrink: 0, marginTop: '0.2em' }} aria-hidden />
      <Text>
        {t('pooling.search.v2.sharingSuspended', {
          count: suspended.length,
          networks: suspended.map((network) => network.name).join(', '),
        })}
      </Text>
    </HStack>
  )
}
