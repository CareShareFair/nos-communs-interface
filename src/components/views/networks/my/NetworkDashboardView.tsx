import { useQuery } from '@apollo/client/react'
import { Flex, Grid, Stack } from '@chakra-ui/react'
import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { PeriodFilterSelector } from '@/components/molecules/Dashboard/PeriodFilterSelector'
import {
  inContextualUserSpace,
  WithUserProps,
} from '@/components/templates/AccountManagement/inUserSpace'
import { PeriodFilterProvider } from '@/contexts/PeriodFilterContext'
import {
  NetworkShowView_NetworkDocument,
  NetworkShowView_NetworkQuery,
  NetworkShowView_NetworkQueryVariables,
} from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useContextSwitchDispatcher } from '@/hooks/useContextSwitchDispatcher'
import { useSwitchContext } from '@/hooks/useSwitchContext'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import {
  type NetworkContextualSpaceLoaderData,
  networkContextualSpaceRouteId,
} from '@/routes/loaders/contextualDashboardLoaders'
import { generatePath, useParams, useRouteLoaderData } from '@/routing'

import { NetworkActivityTimelineWidget } from './NetworkActivityTimelineWidget'
import { NetworkCommunityLeaderboardWidget } from './NetworkCommunityLeaderboardWidget'
import { NetworkDashboardFleetSection } from './NetworkDashboardFleetSection'
import { NetworkDashboardSearchTrendsSection } from './NetworkDashboardSearchTrendsSection'
import { NetworkDashboardStats } from './NetworkDashboardStats'
import { NetworkMembersActivityWidget } from './NetworkMembersActivityWidget'
import { NetworkOnboardingMissionsWidget } from './NetworkOnboardingMissionsWidget'
import { useNetworkDashboardWelcomeTour } from './useNetworkDashboardWelcomeTour'

const NetworkDashboard = () => {
  const { t } = useTranslation()
  const { slug: paramSlug } = useParams<{ slug: string }>()
  const { kind, slug: loaderSlug } = useRouteLoaderData(
    networkContextualSpaceRouteId
  ) as NetworkContextualSpaceLoaderData
  const slug = loaderSlug
  const { contextIri } = useContext()
  const { switchContext, isSwitching } = useSwitchContext()
  const { dispatchContextSwitchNavigation } = useContextSwitchDispatcher()

  if (!paramSlug) {
    throw new Error('slug is required')
  }
  if (kind !== 'network' || paramSlug !== slug) {
    throw new Error('Network dashboard route loader mismatch')
  }

  const { data, loading, error } = useQuery<
    NetworkShowView_NetworkQuery,
    NetworkShowView_NetworkQueryVariables
  >(NetworkShowView_NetworkDocument, {
    variables: {
      id: generatePath(NetworksRoutes.IRI, { slug }),
    },
  })

  const network = data?.network
  const isContextReady = contextIri != null && contextIri === network?.id
  const shouldStartWelcomeTour = Boolean(
    network?.id && isContextReady && !loading && !isSwitching
  )
  useNetworkDashboardWelcomeTour(shouldStartWelcomeTour)

  useEffect(() => {
    if (!network?.id) {
      return
    }

    if (contextIri === network.id) {
      return
    }

    // Another context is active (circle, other network, etc.): follow it via URL only.
    // Calling switchContext(network.id) here would undo a cross-tab or menu switch.
    if (contextIri != null && contextIri !== network.id) {
      dispatchContextSwitchNavigation(contextIri)
      return
    }

    if (isSwitching) {
      return
    }

    void switchContext(network.id, network.name).catch((error) => {
      console.error('Error switching context to network:', error)
    })
  }, [
    network?.id,
    network?.name,
    contextIri,
    switchContext,
    dispatchContextSwitchNavigation,
    isSwitching,
  ])

  if (error) {
    return <div>{t('global:error')}</div>
  }

  if (loading || !network || isSwitching) {
    return <FullScreenLoader />
  }

  if (!isContextReady) {
    return <FullScreenLoader />
  }

  const circleSlugs =
    network.circles?.edges
      ?.map((edge) => edge?.node?.slug)
      .filter((slug): slug is string => Boolean(slug)) ?? []

  return (
    <PeriodFilterProvider>
      <Meta
        title={t('networks.dashboard.meta.title', {
          name: network.name,
        })}
      />
      <Flex flexDir="column" gap="5" pb="20">
        <div data-tour="network-dashboard-stats">
          <NetworkDashboardStats network={network} />
        </div>

        <div data-tour="network-dashboard-period-selector">
          <PeriodFilterSelector />
        </div>
        <Grid
          templateColumns={{ base: '1fr', md: '1fr 1fr', xl: '1fr 1fr 1fr' }}
          gap="6"
          alignItems="start"
        >
          <Stack gap="4">
            <NetworkOnboardingMissionsWidget network={network} />
            <div data-tour="network-dashboard-activity">
              <NetworkActivityTimelineWidget />
            </div>
          </Stack>
          <Stack gap="4">
            <div data-tour="network-dashboard-top-communities">
              <NetworkCommunityLeaderboardWidget />
            </div>
            <div data-tour="network-dashboard-new-members">
              <NetworkMembersActivityWidget
                networkSlug={network.slug}
                circleSlugs={circleSlugs}
              />
            </div>
          </Stack>
          <Stack gap="4">
            <div data-tour="network-dashboard-fleet">
              <NetworkDashboardFleetSection />
            </div>
            <div data-tour="network-dashboard-alerts">
              <NetworkDashboardSearchTrendsSection networkSlug={network.slug} />
            </div>
          </Stack>
        </Grid>
      </Flex>
    </PeriodFilterProvider>
  )
}

export const NetworkDashboardPage = NetworkDashboard

export const NetworkDashboardView = inContextualUserSpace(
  (_props: WithUserProps) => <NetworkDashboard />
)
