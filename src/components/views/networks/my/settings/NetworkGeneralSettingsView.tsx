import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuLibrary, LuSettings } from 'react-icons/lu'

import { ConfigurationFormBlock } from '@/components/molecules/Form/Networks/ConfigurationFormBlock'
import { InformationFormBlock } from '@/components/molecules/Form/Networks/InformationFormBlock'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { SettingsCard } from '@/components/ui/settings-card'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import { NetworkOrganizationKindSection } from './organizationKind/NetworkOrganizationKindSection'

/**
 * Hub "General" page: network identity, default material sharing and — for whoever manages the
 * subscription — the kind of organisation running the network, which sets its price.
 */
export const NetworkGeneralSettings = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()

  return (
    <HubPage title={t('hub.nav.general')}>
      <SettingsCard
        icon={LuSettings}
        title={t('networks.edit.informations.title')}
        description={t('networks.edit.informations.subTitle')}
      >
        <InformationFormBlock />
      </SettingsCard>
      <SettingsCard
        icon={LuLibrary}
        title={t('networks.edit.sharing.title')}
        description={t('networks.edit.sharing.subTitle')}
      >
        <ConfigurationFormBlock />
      </SettingsCard>
      {slug && (
        <NetworkOrganizationKindSection
          networkIri={generatePath(NetworksRoutes.IRI, { slug })}
        />
      )}
    </HubPage>
  )
}

export const NetworkGeneralSettingsPage = NetworkGeneralSettings
