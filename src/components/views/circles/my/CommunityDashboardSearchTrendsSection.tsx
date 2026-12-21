import { skipToken, useQuery } from '@apollo/client/react'

import { SEARCH_TRENDS_PERIOD_DAYS } from '@/components/molecules/Dashboard/SearchTrends/searchTrends'
import { SearchTrendsCard } from '@/components/molecules/Dashboard/SearchTrends/SearchTrendsCard'
import {
  CommunityDashboardSearchTrendsSectionDocument,
  CommunityDashboardSearchTrendsSectionQuery,
  CommunityDashboardSearchTrendsSectionQueryVariables,
} from '@/graphql/api/generated'

type CommunityDashboardSearchTrendsSectionProps = {
  /** Slug of the community whose members' saved searches are summarised. */
  circleSlug: string
}

/** What the members of the community look for, as anonymous statistics (COM-257). */
export const CommunityDashboardSearchTrendsSection = ({
  circleSlug,
}: CommunityDashboardSearchTrendsSectionProps) => {
  const { data, loading, error } = useQuery<
    CommunityDashboardSearchTrendsSectionQuery,
    CommunityDashboardSearchTrendsSectionQueryVariables
  >(
    CommunityDashboardSearchTrendsSectionDocument,
    circleSlug
      ? {
          variables: {
            circleId: circleSlug,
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
      scope="circle"
      slug={circleSlug}
    />
  )
}
