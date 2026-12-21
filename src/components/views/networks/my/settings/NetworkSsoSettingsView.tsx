import { useQuery } from '@apollo/client/react'
import { Card, Heading, Stack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { NetworkProConnectFormBlock } from '@/components/molecules/Form/Networks/NetworkProConnectFormBlock'
import { NetworkSsoFormBlock } from '@/components/molecules/Form/Networks/NetworkSsoFormBlock'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { useColorModeValue } from '@/components/ui/color-mode'
import { NetworkSsoSettingsViewDocument } from '@/graphql/api/generated'
import { useStateSsoFeature } from '@/hooks/featureFlags'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import { NetworkSsoUpsellCard } from './NetworkSsoUpsellCard'

/**
 * Hub "Single sign-on (SSO)" page. Two independently plan-gated sections, both carried by the
 * Signature plan since the back's Version20260803120000:
 *  - the network's own OIDC connector (feature code `sso`);
 *  - ProConnect for public agents (feature code `sso_proconnect`).
 * A collectivité can run both, each on its own email domains.
 */
export const NetworkSsoSettings = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const cardBgColor = useColorModeValue('gray.50', 'gray.800')
  const stateSsoEnabled = useStateSsoFeature()

  if (!slug) {
    throw new Error('slug is required')
  }

  const { error, data, loading } = useQuery(NetworkSsoSettingsViewDocument, {
    variables: {
      id: generatePath(NetworksRoutes.IRI, { slug }),
    },
  })

  if (error) {
    return t('global:error')
  }

  if (loading || !data?.network) {
    return <FullScreenLoader />
  }

  return (
    <HubPage
      title={t('networks.edit.sso.title')}
      description={t('networks.edit.sso.subTitle')}
    >
      <Stack gap={6}>
        <Card.Root rounded="2xl" p={{ base: 4, md: 10 }} bgColor={cardBgColor}>
          <Card.Body>
            <Stack gap={4}>
              <Heading size="md">
                {t('networks.edit.sso.groups.customConnector')}
              </Heading>
              {data.network.hasSsoFeature ? (
                <NetworkSsoFormBlock />
              ) : (
                <NetworkSsoUpsellCard />
              )}
            </Stack>
          </Card.Body>
        </Card.Root>

        {/* Hidden wholesale while the feature flag is off: not even the upsell card, which
            names ProConnect. */}
        {stateSsoEnabled ? (
          <Card.Root
            rounded="2xl"
            p={{ base: 4, md: 10 }}
            bgColor={cardBgColor}
          >
            <Card.Body>
              <Stack gap={4}>
                <Heading size="md">
                  {t('networks.edit.sso.proConnect.title')}
                </Heading>
                {data.network.hasProConnectSsoFeature ? (
                  <NetworkProConnectFormBlock />
                ) : (
                  <NetworkSsoUpsellCard variant="proConnect" />
                )}
              </Stack>
            </Card.Body>
          </Card.Root>
        ) : null}
      </Stack>
    </HubPage>
  )
}

export const NetworkSsoSettingsPage = NetworkSsoSettings
