import { useQuery } from '@apollo/client/react'
import { Card, SimpleGrid, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { LicenceBillingCard } from '@/components/molecules/Subscription/LicenceBillingCard'
import { SeatsUsageGauge } from '@/components/molecules/Subscription/SeatsUsageGauge'
import { SubscriptionPlanCard } from '@/components/molecules/Subscription/SubscriptionPlanCard'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { showsNetworkTerritory } from '@/domain/network/organizationKind'
import { NetworkSubscriptionSettingsViewDocument } from '@/graphql/api/generated'
import { useSubscriptionPortalFeature } from '@/hooks/featureFlags'
import { openLicensingPortal } from '@/licensing/openLicensingPortal'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import { NetworkTerritorySection } from './territory/NetworkTerritorySection'

/**
 * Hub "Subscription" page: the licence as the application knows it — plan, seats, period — and
 * the payment summary the billing service pushes. Paying happens on the portal, another site;
 * on a self-hosted instance there is none, and the page says so. Payments roll out behind the
 * `subscription-portal` flag: while it is off, a hosted instance shows the licence and seats only.
 */
export const NetworkSubscriptionSettings = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const [opening, setOpening] = React.useState(false)
  const paymentsEnabled = useSubscriptionPortalFeature()

  if (!slug) {
    throw new Error('slug is required')
  }

  const networkIri = generatePath(NetworksRoutes.IRI, { slug })
  const { error, data } = useQuery(NetworkSubscriptionSettingsViewDocument, {
    variables: { id: networkIri },
    // The licence changes outside this page (a payment on the portal, an administrator) and
    // the Apollo cache is restored from sessionStorage on reload: back from the portal, a
    // cache-first read would show the licence as it was before. Always confirm against the API.
    fetchPolicy: 'cache-and-network',
  })

  const network = data?.network
  const subscription = network?.subscription
  const usedSeats =
    network?.circles?.edges?.filter((edge) => Boolean(edge?.node)).length ?? 0
  const portalAvailable = Boolean(subscription?.portalAvailable)
  // The self-hosted note is not a payment: it stays, flag or not (such instances rarely run
  // PostHog anyway). Only the hosted payment card waits for the flag.
  const showBillingCard = !portalAvailable || paymentsEnabled

  const handleOpenPortal = async () => {
    if (!network) return
    setOpening(true)
    const handoff = await openLicensingPortal(network.id)
    // On success the browser is leaving: the button stays busy until the portal shows.
    if (!handoff.ok) {
      toast.error(t(`toasts:networks.subscription.portal.${handoff.reason}`))
      setOpening(false)
    }
  }

  if (error) {
    return t('global:error')
  }
  if (!network) {
    return <FullScreenLoader />
  }

  return (
    <HubPage
      title={t('networks.edit.subscription.title')}
      description={t('networks.edit.subscription.subTitle')}
    >
      {!subscription ? (
        <Text color="fg.muted">{t('networks.edit.subscription.empty')}</Text>
      ) : (
        <Stack gap={6}>
          <SimpleGrid columns={{ base: 1, lg: 2 }} gap={6} alignItems="stretch">
            <SubscriptionPlanCard
              subscription={subscription}
              tone={portalAvailable ? 'licensed' : 'selfHosted'}
            />
            <Card.Root rounded="2xl">
              <Card.Body justifyContent="center">
                <SeatsUsageGauge
                  usedSeats={usedSeats}
                  totalSeats={subscription.seats}
                />
              </Card.Body>
            </Card.Root>
          </SimpleGrid>

          {showBillingCard && (
            <LicenceBillingCard
              subscription={subscription}
              portalAvailable={portalAvailable}
              onOpenPortal={() => void handleOpenPortal()}
              opening={opening}
            />
          )}
        </Stack>
      )}
      {/* Not a payment: the local authority is shown whatever the subscription-portal flag —
          but only where it is billed, a local authority on the Signature plan. */}
      {showsNetworkTerritory({
        planSlug: subscription?.plan?.slug,
        organizationKind: network.organizationKind,
      }) && <NetworkTerritorySection networkIri={networkIri} />}
    </HubPage>
  )
}

export const NetworkSubscriptionSettingsPage = NetworkSubscriptionSettings
