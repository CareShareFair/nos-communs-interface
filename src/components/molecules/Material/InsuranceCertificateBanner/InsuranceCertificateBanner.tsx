import { Alert } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { IoShieldCheckmark } from 'react-icons/io5'

import { isInsuranceCertificateValid } from '@/utils/insuranceCertificate'

type InsuranceCertificateBannerProps = {
  insuranceCertificate?: {
    validatedAt?: string | null
    expiresAt?: string | null
  } | null
}

export const InsuranceCertificateBanner: React.FC<
  InsuranceCertificateBannerProps
> = ({ insuranceCertificate }) => {
  const { t } = useTranslation()
  const isValid = isInsuranceCertificateValid(insuranceCertificate)

  if (!isValid) {
    return null
  }

  return (
    <Alert.Root status="info" colorPalette="brand" borderRadius="md">
      <Alert.Indicator>
        <IoShieldCheckmark size={24} />
      </Alert.Indicator>
      <Alert.Content>
        <Alert.Title>
          {t('pooling.material.insuranceCertificate.banner.title')}
        </Alert.Title>
        <Alert.Description>
          {t('pooling.material.insuranceCertificate.banner.description')}
        </Alert.Description>
      </Alert.Content>
    </Alert.Root>
  )
}
