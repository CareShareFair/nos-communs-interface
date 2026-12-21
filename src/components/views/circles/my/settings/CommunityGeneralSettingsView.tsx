import { Card } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { DeleteCircleForm } from '@/components/molecules/Form/Circles/DeleteCircleForm'
import { InformationFormBlock } from '@/components/molecules/Form/Circles/InformationForm/InformationFormBlock'
import { LocationFormBlock } from '@/components/molecules/Form/Circles/LocationForm/LocationFormBlock'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { useColorModeValue } from '@/components/ui/color-mode'
import { FormSection } from '@/components/ui/form-section'
import { useCircle } from '@/contexts/Circles/CommunityContext'

/** Community hub "General" page: identity, location and danger zone. */
export const CommunityGeneralSettings = () => {
  const { t } = useTranslation()
  const { community } = useCircle()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  if (!community) {
    return <FullScreenLoader />
  }

  return (
    <HubPage title={t('hub.nav.general')}>
      <Card.Root rounded="2xl" p={{ base: 4, md: 10 }} bgColor={cardBgColor}>
        <Card.Body gap={10}>
          <FormSection
            title={t('communities.form.informations.title')}
            description={t('communities.form.informations.subTitle')}
          >
            <InformationFormBlock />
          </FormSection>
          <FormSection
            title={t('communities.form.location.title')}
            description={t('communities.form.location.help')}
            emphasisColor="brand.fg"
          >
            <LocationFormBlock />
          </FormSection>
          <FormSection
            title={t('communities.form.dangerZone.title')}
            description={t('communities.form.dangerZone.subTitle')}
          >
            <DeleteCircleForm id={community.id} name={community.name} />
          </FormSection>
        </Card.Body>
      </Card.Root>
    </HubPage>
  )
}

export const CommunityGeneralSettingsPage = CommunityGeneralSettings
