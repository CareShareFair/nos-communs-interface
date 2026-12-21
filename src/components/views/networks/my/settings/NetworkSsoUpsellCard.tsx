import { Card, Link as ExternalLink, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { webPricingUrl } from '@/config/externalLinks'
import { StaticPagesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

interface NetworkSsoUpsellCardProps {
  /**
   * Which capability is missing, so the copy names the right plan. ProConnect is only in the
   * "Collectivité" plan, while the custom connector is in Pro too — pointing an interested
   * collectivité at the wrong plan would be a sales bug.
   */
  variant?: 'sso' | 'proConnect'
}

/** Dashed upsell card shown when the network's plan does not include the capability. */
export const NetworkSsoUpsellCard = ({
  variant = 'sso',
}: NetworkSsoUpsellCardProps = {}) => {
  const { t } = useTranslation()
  const prefix =
    variant === 'proConnect'
      ? 'networks.edit.sso.proConnect.upsell'
      : 'networks.edit.sso.upsell'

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
        <Text fontWeight="medium">{t(`${prefix}.title`)}</Text>
        <Text color="fg.muted" fontSize="sm">
          {t(`${prefix}.description`)}
        </Text>
        <Button
          asChild
          variant="outline"
          colorPalette="brand"
          alignSelf="flex-start"
        >
          {/* Plans live on the marketing site; without its URL, offer contact instead of a dead link. */}
          {webPricingUrl ? (
            <ExternalLink href={webPricingUrl} target="_blank" rel="noreferrer">
              {t('networks.edit.sso.upsell.cta')}
            </ExternalLink>
          ) : (
            <Link to={StaticPagesRoutes.Contact}>
              {t('networks.edit.sso.upsell.cta')}
            </Link>
          )}
        </Button>
      </Card.Body>
    </Card.Root>
  )
}
