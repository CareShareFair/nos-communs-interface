import { CombinedGraphQLErrors } from '@apollo/client/errors'

import { isValidSiret, SIRET_LENGTH } from './siret'

export type TerritoryLookupResult = {
  siren: string
  name: string
  type?: string | null
  population?: number | null
}

/**
 * What the SIRET field knows about the number being typed:
 * - `empty`, `incomplete`: nothing to check yet;
 * - `invalid`: 14 digits whose key is wrong (checked here, or refused by the API);
 * - `loading`: the directory is being asked (the debounce counts as loading);
 * - `found`: the directory knows the local authority;
 * - `unknown`: the directory positively does not know it — the API refuses such a SIRET unless
 *   a population is declared;
 * - `unavailable`: the directory could not answer — the SIRET is kept and the population is
 *   fetched later, so the form goes on.
 */
export type TerritoryLookupState =
  | { status: 'empty' }
  | { status: 'incomplete'; digits: number }
  | { status: 'invalid' }
  | { status: 'loading' }
  | { status: 'found'; territory: TerritoryLookupResult }
  | { status: 'unknown' }
  | { status: 'unavailable' }

export type TerritoryLookupStatus = TerritoryLookupState['status']

/** HTTP status the API attached to the first GraphQL error, if any. */
export const graphQLErrorStatus = (error: unknown): number | null => {
  if (!CombinedGraphQLErrors.is(error)) return null
  const status = error.errors[0]?.extensions?.status
  return typeof status === 'number' ? status : null
}

type DeriveInput = {
  /** Digits currently in the field. */
  digits: string
  /** Digits the lookup was last asked for (the debounced value). */
  settledDigits: string
  loading: boolean
  data?: TerritoryLookupResult | null
  error?: unknown
}

export const deriveTerritoryLookupState = ({
  digits,
  settledDigits,
  loading,
  data,
  error,
}: DeriveInput): TerritoryLookupState => {
  if (digits.length === 0) return { status: 'empty' }
  if (digits.length < SIRET_LENGTH) {
    return { status: 'incomplete', digits: digits.length }
  }
  if (!isValidSiret(digits)) return { status: 'invalid' }
  if (settledDigits !== digits || loading) return { status: 'loading' }

  if (error) {
    switch (graphQLErrorStatus(error)) {
      case 400:
        return { status: 'invalid' }
      case 404:
        return { status: 'unknown' }
      default:
        // 503, a network failure, anything else: the directory did not answer.
        return { status: 'unavailable' }
    }
  }

  return data ? { status: 'found', territory: data } : { status: 'loading' }
}

/**
 * Whether a form may go on with this SIRET. A SIRET the directory could not check is fine
 * (its population comes later); one it positively does not know, or a wrong one, is not.
 */
export const isSiretAcceptable = (status: TerritoryLookupStatus) =>
  status === 'found' || status === 'unavailable'
