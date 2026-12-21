import { Card } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { MediaFormBlock } from '@/components/molecules/Form/Circles/MediaForm/MediaFormBlock'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { useColorModeValue } from '@/components/ui/color-mode'
import { FormSection } from '@/components/ui/form-section'

/** Community hub "Media" page. */
export const CommunityMediaSettings = () => {
  const { t } = useTranslation()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  return (
    <HubPage title={t('hub.nav.media')}>
      <Card.Root rounded="2xl" p={{ base: 4, md: 10 }} bgColor={cardBgColor}>
        <Card.Body>
          <FormSection
            title={t('communities.form.media.title')}
            description={t('communities.form.media.subTitle')}
            emphasisColor="brand.fg"
          >
            <MediaFormBlock />
          </FormSection>
        </Card.Body>
      </Card.Root>
    </HubPage>
  )
}

export const CommunityMediaSettingsPage = CommunityMediaSettings
