import { Card, Stack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { BookingDocumentSettingsForm } from '@/components/molecules/Form/Circles/BookingDocuments/BookingDocumentSettingsForm'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { useColorModeValue } from '@/components/ui/color-mode'
import { useContractTemplatesFeature } from '@/hooks/featureFlags'
import { ExigencesDocuments } from '@/nosCommuns/documents/ExigencesDocuments'
import { useParams } from '@/routing'

/** Community hub "Booking documents" page: document kind, template source, signatories. */
export const CommunityBookingDocumentsSettings = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')
  // Nos Communs : les anciens réglages de Communo (type de document, modèles) ne servent
  // qu'avec les modèles de contrat ; sinon seuls « Contrat et récapitulatif » comptent.
  const modelesActifs = useContractTemplatesFeature()

  if (!slug) {
    throw new Error('slug is required')
  }

  return (
    <HubPage title={t('hub.nav.bookingDocuments')} description={t('communities.settings.bookingDocuments.intro')}>
      <Stack gap={6}>
        <ExigencesDocuments niveau="community" id={`/circles/${slug}`} />
        {modelesActifs && (
          <Card.Root rounded="2xl" p={{ base: 4, md: 10 }} bgColor={cardBgColor}>
            <Card.Body>
              <BookingDocumentSettingsForm slug={slug} />
            </Card.Body>
          </Card.Root>
        )}
      </Stack>
    </HubPage>
  )
}

export const CommunityBookingDocumentsSettingsPage = CommunityBookingDocumentsSettings
