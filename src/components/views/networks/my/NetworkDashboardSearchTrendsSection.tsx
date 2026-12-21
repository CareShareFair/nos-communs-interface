import { skipToken, useQuery } from '@apollo/client/react'

import { SEARCH_TRENDS_PERIOD_DAYS } from '@/components/molecules/Dashboard/SearchTrends/searchTrends'
import { SearchTrendsCard } from '@/components/molecules/Dashboard/SearchTrends/SearchTrendsCard'
import {
  NetworkDashboardSearchTrendsSectionDocument,
  NetworkDashboardSearchTrendsSectionQuery,
  NetworkDashboardSearchTrendsSectionQueryVariables,
} from '@/graphql/api/generated'

type NetworkDashboardSearchTrendsSectionProps = {
  /** Slug of the network whose communities' members' saved searches are summarised. */
  networkSlug: string
}

/** What the members of the network's communities look for, as anonymous statistics (COM-257). */
export const NetworkDashboardSearchTrendsSection = ({
  networkSlug,
}: NetworkDashboardSearchTrendsSectionProps) => {
  const { data, loading, error } = useQuery<
    NetworkDashboardSearchTrendsSectionQuery,
    NetworkDashboardSearchTrendsSectionQueryVariables
  >(
    NetworkDashboardSearchTrendsSectionDocument,
    networkSlug
      ? {
          variables: {
            networkId: networkSlug,
            periodDays: SEARCH_TRENDS_PERIOD_DAYS,
          },
        }
      : skipToken
  )

  return (
    <SearchTrendsCard
      data={data?.savedSearchTrends}
      loading={loading}
      error={Boolean(error)}
      scope="network"
      slug={networkSlug}
    />
  )
}
