import { DATA_TOUR_NETWORK_DASHBOARD } from '@/productTour/tourIds'

type NetworkDashboardTourKey = keyof typeof DATA_TOUR_NETWORK_DASHBOARD

export function networkDashboardDataTourSelector(
  key: NetworkDashboardTourKey
): string {
  return `[data-tour="${DATA_TOUR_NETWORK_DASHBOARD[key]}"]`
}
