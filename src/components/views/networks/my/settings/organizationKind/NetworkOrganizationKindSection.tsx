import { useQuery } from '@apollo/client/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBuilding2 } from 'react-icons/lu'

import { SettingsCard } from '@/components/ui/settings-card'
import { organizationKindFromApi } from '@/domain/network/organizationKind'
import { NetworkOrganizationKindSectionDocument } from '@/graphql/api/generated'

import { NetworkOrganizationKindDisplay } from './NetworkOrganizationKindDisplay'
import { NetworkOrganizationKindForm } from './NetworkOrganizationKindForm'
import { canChangeOrganizationKind } from './networkOrganizationKindView'

/**
 * The "Type de réseau" card of the general settings: association, company or local authority.
 * The kind sets the price of the licence (and, for a local authority, carries its SIRET), so it
 * is shown to whoever may manage the subscription. A network without a kind opens on the choice.
 */
export const NetworkOrganizationKindSection = ({
  networkIri,
}: {
  networkIri: string
}) => {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const { data } = useQuery(NetworkOrganizationKindSectionDocument, {
    variables: { id: networkIri },
    // The territory may be refreshed or validated elsewhere (directory, administrator).
    fetchPolicy: 'cache-and-network',
  })
  const network = data?.network

  if (!network || !canChangeOrganizationKind(network)) return null

  const kind = organizationKindFromApi(network.organizationKind)

  return (
    <SettingsCard
      icon={LuBuilding2}
      title={t('networks.edit.organizationKind.title')}
      description={t('networks.edit.organizationKind.subTitle')}
    >
      {editing || !kind ? (
        <NetworkOrganizationKindForm
          networkId={network.id}
          network={network}
          cancellable={Boolean(kind)}
          onDone={() => setEditing(false)}
        />
      ) : (
        <NetworkOrganizationKindDisplay
          kind={kind}
          network={network}
          onEdit={() => setEditing(true)}
        />
      )}
    </SettingsCard>
  )
}
