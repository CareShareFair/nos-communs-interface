import { graphQLErrorStatus } from '@/domain/territory/territoryLookupState'

/**
 * The API refuses a territory with HTTP 400 and its reason, translated, as the error message
 * (unknown SIRET, SIRET required…): shown as is, inline. Anything else is not the manager's to fix.
 */
export const territoryErrorMessage = (error: unknown) =>
  graphQLErrorStatus(error) === 400 && error instanceof Error
    ? error.message
    : null
