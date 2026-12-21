import { useQuery } from '@apollo/client/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuLandmark } from 'react-icons/lu'

import { SettingsCard } from '@/components/ui/settings-card'
import { NetworkTerritorySectionDocument } from '@/graphql/api/generated'

import { NetworkTerritoryDisplay } from './NetworkTerritoryDisplay'
import { NetworkTerritoryForm } from './NetworkTerritoryForm'
import { canReadNetworkTerritory } from './networkTerritoryView'

/**
 * The "Collectivité" block of a network's subscription: the local authority that carries the
 * network, and the population its local-authority licence is billed on. Rendered for a local
 * authority on the Signature plan only (see `showsNetworkTerritory`), to whoever may manage the
 * subscription — not a payment, so not behind the subscription-portal flag. The SIRET is chosen
 * with the network's type, in the general settings; here it can be changed, never removed.
 */
export const NetworkTerritorySection = ({
  networkIri,
}: {
  networkIri: string
}) => {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const { data } = useQuery(NetworkTerritorySectionDocument, {
    variables: { id: networkIri },
    // The population may be refreshed or validated elsewhere (directory, administrator).
    fetchPolicy: 'cache-and-network',
  })
  const network = data?.network

  if (!network || !canReadNetworkTerritory(network)) return null

  return (
    <SettingsCard
      icon={LuLandmark}
      title={t('networks.edit.territory.title')}
      description={t('networks.edit.territory.subTitle')}
    >
      {editing ? (
        <NetworkTerritoryForm
          networkId={network.id}
          network={network}
          onDone={() => setEditing(false)}
        />
      ) : (
        <NetworkTerritoryDisplay
          network={network}
          onEdit={() => setEditing(true)}
        />
      )}
    </SettingsCard>
  )
}
