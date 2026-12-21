/** The territory fields the API exposes on a network and on a community. */
export type TerritoryFields = {
  territorySiret?: string | null
  territoryName?: string | null
  territoryPopulation?: number | null
  territoryPopulationSource?: string | null
  territoryPopulationValidated?: boolean | null
}

/**
 * Where a territory's population stands:
 * - `none`: no territory;
 * - `awaiting`: a SIRET the directory could not check yet, population to come;
 * - `beffroi`: population from INSEE, through the Beffroi directory;
 * - `declaredPending` / `declaredValidated`: a declared population, before and after
 *   Communo checked it.
 */
export type TerritorySourceStatus =
  'none' | 'awaiting' | 'beffroi' | 'declaredPending' | 'declaredValidated'

export const territorySourceStatus = (
  territory: TerritoryFields | null | undefined
): TerritorySourceStatus => {
  switch (territory?.territoryPopulationSource) {
    case 'beffroi':
      return 'beffroi'
    case 'declared':
      return territory.territoryPopulationValidated
        ? 'declaredValidated'
        : 'declaredPending'
    default:
      return territory?.territorySiret ? 'awaiting' : 'none'
  }
}

/** Whether an administrator has a declared population to validate. */
export const needsPopulationValidation = (
  territory: TerritoryFields | null | undefined
) => territorySourceStatus(territory) === 'declaredPending'

/** Beffroi's organisation types, as their translation keys. */
const ORGANIZATION_TYPES = [
  'COMMUNE',
  'CC',
  'CA',
  'CU',
  'METROPOLE',
  'DEPT_REGION',
] as const

export const organizationTypeKey = (type: string | null | undefined) => {
  const normalized = type?.toUpperCase()
  return ORGANIZATION_TYPES.find((known) => known === normalized) ?? null
}
