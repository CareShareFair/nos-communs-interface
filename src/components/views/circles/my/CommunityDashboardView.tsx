import { useQuery } from '@apollo/client/react'
import { Flex, Grid, Stack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import {
  CommunityDashboardBookingsProvider,
  CommunityDashboardBookingsSection,
  CommunityDashboardPeriodSelector,
} from '@/components/views/circles/my/CommunityDashboardBookingsSection'
import { CommunityDashboardFleetSection } from '@/components/views/circles/my/CommunityDashboardFleetSection'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import { PeriodFilterProvider } from '@/contexts/PeriodFilterContext'
import {
  CommunityDashboardViewDocument,
  CommunityDashboardViewQuery,
  CommunityDashboardViewQueryVariables,
} from '@/graphql/api/generated'
import { useCommunitySwitcher } from '@/hooks/useCommunitySwitcher'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import {
  type CommunityContextualSpaceLoaderData,
  communityContextualSpaceRouteId,
} from '@/routes/loaders/contextualDashboardLoaders'
import { generatePath, useParams, useRouteLoaderData } from '@/routing'

import { CommunityDashboardSearchTrendsSection } from './CommunityDashboardSearchTrendsSection'
import { CommunityDashboardStats } from './CommunityDashboardStats'
import { useCommunityDashboardWelcomeTour } from './useCommunityDashboardWelcomeTour'

/**
 * "Vue d'ensemble" section of the community space. The identity header, the
 * public-page link and the section nav live in the surrounding
 * `(community)` layout, so this view only renders the widgets.
 */
export const CommunityDashboard = () => {
  const { t } = useTranslation()
  const { slug: paramSlug } = useParams<{
    slug: string
  }>()
  const { kind, slug: loaderSlug } = useRouteLoaderData(
    communityContextualSpaceRouteId
  ) as CommunityContextualSpaceLoaderData
  const slug = loaderSlug
  const { community } = useCircle()

  if (!paramSlug) {
    throw new Error('slug is required')
  }
  if (kind !== 'community' || paramSlug !== slug) {
    throw new Error('Community dashboard route loader mismatch')
  }

  const { error, data } = useQuery<
    CommunityDashboardViewQuery,
    CommunityDashboardViewQueryVariables
  >(CommunityDashboardViewDocument, {
    variables: {
      id: generatePath(CommunitiesRoutes.IRI, { slug }),
    },
  })

  // Use the shared hook to set community and switch context if needed
  // @ts-ignore - hook used for side effects
  useCommunitySwitcher(data?.circle)
  useCommunityDashboardWelcomeTour(Boolean(community?.id))

  if (error) {
    return t('global:error')
  }

  if (!community) {
    return <FullScreenLoader />
  }

  return (
    <PeriodFilterProvider>
      <Meta
        title={t('communities.dashboard.meta.title', { name: community.name })}
      />

      <Flex flexDir="column" gap="5" pb="20">
        <div data-tour="community-dashboard-stats">
          <CommunityDashboardStats />
        </div>
        <CommunityDashboardBookingsProvider>
          <Stack gap="6">
            <div data-tour="community-dashboard-period-selector">
              <CommunityDashboardPeriodSelector />
            </div>
            <Grid
              templateColumns={{ base: '1fr', lg: '2fr 1fr' }}
              gap="6"
              alignItems="start"
            >
              <div data-tour="community-dashboard-bookings">
                <CommunityDashboardBookingsSection />
              </div>
              <Stack gap="6">
                <div data-tour="community-dashboard-fleet">
                  <CommunityDashboardFleetSection />
                </div>
                <div data-tour="community-dashboard-alerts">
                  <CommunityDashboardSearchTrendsSection circleSlug={slug} />
                </div>
              </Stack>
            </Grid>
          </Stack>
        </CommunityDashboardBookingsProvider>
      </Flex>
    </PeriodFilterProvider>
  )
}

// The `(community)` layout owns the CommunityProvider and the space chrome.
export const CommunityDashboardPage = CommunityDashboard
