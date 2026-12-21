import { CombinedGraphQLErrors } from '@apollo/client/errors'

import { parsePopulation } from '@/domain/territory/population'

import type { CircleWizardFormData } from './types'

/**
 * Why a community could not be created, as far as the person can act on it:
 * - `seatLimit`: the network's licence has no seat left (422 on `networks`);
 * - `territory`: the local authority's SIRET or declaration was refused (400);
 * - `unknown`: anything else.
 */
export type CreateCommunityFailure =
  | { kind: 'seatLimit'; message: string }
  | { kind: 'territory'; message: string }
  | { kind: 'unknown' }

type ErrorExtensions = {
  status?: unknown
  violations?: { propertyPath?: string; path?: string; message?: string }[]
}

/** The API prefixes a violation's message with its path ("networks: …"). */
const stripPath = (message: string) => message.replace(/^[\w.[\]]+:\s+/, '')

export const describeCreateCommunityError = (
  error: unknown
): CreateCommunityFailure => {
  if (!CombinedGraphQLErrors.is(error)) return { kind: 'unknown' }
  const [first] = error.errors
  const extensions = (first?.extensions ?? {}) as ErrorExtensions

  if (extensions.status === 422) {
    const violation = extensions.violations?.find(
      (item) => (item.propertyPath ?? item.path) === 'networks'
    )
    if (violation || /networks/.test(first?.message ?? '')) {
      return {
        kind: 'seatLimit',
        message: stripPath(violation?.message ?? first?.message ?? ''),
      }
    }
  }
  if (extensions.status === 400 && first?.message) {
    return { kind: 'territory', message: first.message }
  }
  return { kind: 'unknown' }
}

/** The territory part of `createCircle`'s input: only local authorities carry one. */
export const territoryInput = (
  values: Pick<
    CircleWizardFormData,
    | 'type'
    | 'territoryMode'
    | 'siret'
    | 'declaredTerritoryName'
    | 'declaredPopulation'
  >
) => {
  if (values.type !== 'local_authority') return {}
  if (values.territoryMode === 'declared') {
    return {
      declaredTerritoryName: values.declaredTerritoryName.trim(),
      declaredPopulation: parsePopulation(values.declaredPopulation),
    }
  }
  return { siret: values.siret }
}

/** `/networks/vega` → `vega`. */
export const networkSlugFromIri = (iri: string) =>
  iri.split('/').filter(Boolean).pop() ?? null
