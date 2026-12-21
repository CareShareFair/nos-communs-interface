import { Card } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { InsuranceCertificateFormBlock } from '@/components/molecules/Form/Circles/InsuranceForm/InsuranceCertificateFormBlock'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { useColorModeValue } from '@/components/ui/color-mode'
import { FormSection } from '@/components/ui/form-section'

/** Community hub "Insurance" page. */
export const CommunityInsuranceSettings = () => {
  const { t } = useTranslation()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')

  return (
    <HubPage title={t('hub.nav.insurance')}>
      <Card.Root rounded="2xl" p={{ base: 4, md: 10 }} bgColor={cardBgColor}>
        <Card.Body>
          <FormSection
            title={t('communities.form.insuranceCertificate.title')}
            description={t('communities.form.insuranceCertificate.subTitle')}
            emphasisColor="brand.fg"
          >
            <InsuranceCertificateFormBlock />
          </FormSection>
        </Card.Body>
      </Card.Root>
    </HubPage>
  )
}

export const CommunityInsuranceSettingsPage = CommunityInsuranceSettings
