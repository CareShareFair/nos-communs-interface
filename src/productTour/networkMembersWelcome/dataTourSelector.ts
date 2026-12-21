import { DATA_TOUR_NETWORK_MEMBERS } from '@/productTour/tourIds'

export type NetworkMembersTourAnchor = keyof typeof DATA_TOUR_NETWORK_MEMBERS

export function networkMembersDataTourSelector(
  anchor: NetworkMembersTourAnchor
): string {
  return `[data-tour="${DATA_TOUR_NETWORK_MEMBERS[anchor]}"]`
}
