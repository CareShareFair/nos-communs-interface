import { useQuery } from '@apollo/client/react'
import { Flex, HStack } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink, LuPowerOff } from 'react-icons/lu'

import { SplitButton } from '@/components/atoms/Button/SplitButton'
import { H2 } from '@/components/atoms/Heading'
import { NetworkDisableDialog } from '@/components/molecules/Networks/NetworkDisableDialog'
import { reachableSpaceUrl } from '@/config/env'
import { NetworkLogo } from '@/components/molecules/User/Network/NetworkLogo'
import {
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'

type NetworkSpaceHeaderProps = {
  slug: string
}

/**
 * Persistent network identity, rendered above the horizontal section nav and
 * kept mounted across sections. Reuses the cached `NetworkShowView_Network`
 * query (the dashboard already runs it) so it costs no extra round-trip. Hosts
 * the network-level actions previously inline on the dashboard: "voir la page
 * publique" and, in the overflow, disabling the network.
 */
export const NetworkSpaceHeader = ({ slug }: NetworkSpaceHeaderProps) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [disableOpen, setDisableOpen] = useState(false)

  const { data } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: { id: generatePath(NetworksRoutes.IRI, { slug }) },
  })

  const network = data?.network
  if (!network) {
    return null
  }

  return (
    <>
      <Flex align="center" justify="space-between" gap="4" wrap="wrap">
        <HStack gap="3" minW={0}>
          <NetworkLogo network={network} size="lg" />
          <H2>{network.name}</H2>
        </HStack>
        <SplitButton
          colorPalette="brand"
          size="md"
          buttonLabel={
            <HStack gap="2">
              <LuExternalLink />
              {t('networks.dashboard.actions.show')}
            </HStack>
          }
          {...(network.dedicatedSpaceUrl
            ? // A network with a space of its own is not on this domain, and its page here is
              // the emptied shell the scope filter leaves behind. Send people where the content
              // lives — the same choice the community directory already makes when it follows a
              // dedicated space's card.
              //
              // The address comes from the API rather than from the slug: a network may answer on
              // partage.ma-ville.fr, and only the API knows which of its domains actually serves.
              // Through `reachableSpaceUrl` because the API answers with a host and no port,
              // which is right everywhere but a space opened on a developer's machine.
              { primaryHref: reachableSpaceUrl(network.dedicatedSpaceUrl) }
            : {
                primaryTo: generatePath(NetworksRoutes.MyShow, {
                  slug: network.slug,
                }),
              })}
          menuItems={[
            {
              value: 'disable',
              label: t('networks.my_networks.index.table.actions.disable'),
              icon: <LuPowerOff />,
              destructive: true,
              onClick: () => setDisableOpen(true),
            },
          ]}
        />
      </Flex>
      <NetworkDisableDialog
        networkId={network.id}
        networkName={network.name ?? ''}
        open={disableOpen}
        onOpenChange={setDisableOpen}
        onDisabled={() => navigate(generatePath(NetworksRoutes.MyNetworks))}
      />
    </>
  )
}
