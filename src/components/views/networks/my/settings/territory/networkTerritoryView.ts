import {
  type TerritoryFields,
  territorySourceStatus,
} from '@/domain/territory/territoryStatus'

export type NetworkTerritoryData = TerritoryFields & {
  communitiesPopulation?: number | null
  billablePopulation?: number | null
  billablePopulationFromCommunities?: boolean | null
  billablePopulationStatus?: string | null
}

/**
 * What the network's "Collectivité" block says about the population the licence is billed on:
 * - `ready`: a usable population, from the network's own territory or — when they total more —
 *   from its local-authority communities (`fromCommunities`);
 * - `pending`: only declared populations, waiting for Communo's validation;
 * - `awaiting`: a SIRET whose population the directory has not given yet;
 * - `none`: nothing to say.
 */
export type BillablePopulationView =
  | { kind: 'ready'; population: number; fromCommunities: boolean }
  | { kind: 'pending' }
  | { kind: 'awaiting' }
  | { kind: 'none' }

export const billablePopulationView = (
  network: NetworkTerritoryData
): BillablePopulationView => {
  if (
    network.billablePopulationStatus === 'ready' &&
    network.billablePopulation != null
  ) {
    return {
      kind: 'ready',
      population: network.billablePopulation,
      fromCommunities: network.billablePopulationFromCommunities === true,
    }
  }
  if (network.billablePopulationStatus === 'pending_validation') {
    return { kind: 'pending' }
  }
  if (territorySourceStatus(network) === 'awaiting') return { kind: 'awaiting' }
  return { kind: 'none' }
}

/**
 * Field security nulls every territory field for a reader who cannot manage the subscription;
 * the status is never null otherwise. Such a reader is not shown the block.
 */
export const canReadNetworkTerritory = (
  network: NetworkTerritoryData | null | undefined
) => Boolean(network?.billablePopulationStatus)
