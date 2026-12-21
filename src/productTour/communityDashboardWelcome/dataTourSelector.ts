import { DATA_TOUR_COMMUNITY_DASHBOARD } from '@/productTour/tourIds'

type CommunityDashboardTourKey = keyof typeof DATA_TOUR_COMMUNITY_DASHBOARD

export function communityDashboardDataTourSelector(
  key: CommunityDashboardTourKey
): string {
  return `[data-tour="${DATA_TOUR_COMMUNITY_DASHBOARD[key]}"]`
}
