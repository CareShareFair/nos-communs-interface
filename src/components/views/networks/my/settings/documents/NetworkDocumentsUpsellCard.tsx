import { Card, Link as ExternalLink, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { webPricingUrl } from '@/config/externalLinks'
import { StaticPagesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

/**
 * Dashed upsell card shown when the network's plan does not carry the contract templates
 * feature. Same shape as the SSO and webhooks cards: templates are a Signature capability.
 */
export const NetworkDocumentsUpsellCard = () => {
  const { t } = useTranslation()

  return (
    <Card.Root
      size="sm"
      width="full"
      borderRadius="lg"
      borderWidth="1px"
      borderStyle="dashed"
      borderColor="gray.300"
      _dark={{ borderColor: 'gray.600' }}
    >
      <Card.Body gap={3}>
        <Text fontWeight="medium">
          {t('networks.edit.documents.upsell.title')}
        </Text>
        <Text color="fg.muted" fontSize="sm">
          {t('networks.edit.documents.upsell.description')}
        </Text>
        <Button
          asChild
          variant="outline"
          colorPalette="brand"
          alignSelf="flex-start"
        >
          {webPricingUrl ? (
            <ExternalLink href={webPricingUrl} target="_blank" rel="noreferrer">
              {t('networks.edit.documents.upsell.cta')}
            </ExternalLink>
          ) : (
            <Link to={StaticPagesRoutes.Contact}>
              {t('networks.edit.documents.upsell.cta')}
            </Link>
          )}
        </Button>
      </Card.Body>
    </Card.Root>
  )
}
