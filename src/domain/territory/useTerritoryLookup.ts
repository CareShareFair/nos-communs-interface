import { useQuery } from '@apollo/client/react'
import { useEffect, useState } from 'react'

import { TerritoryLookupDocument } from '@/graphql/api/generated'

import { isValidSiret } from './siret'
import {
  deriveTerritoryLookupState,
  type TerritoryLookupState,
} from './territoryLookupState'

export const TERRITORY_LOOKUP_DEBOUNCE_MS = 350

/**
 * Asks the directory (Beffroi, through the API) about a SIRET once the person stops typing.
 * Only a well-formed SIRET is sent: a wrong key is caught here, without a round trip.
 */
export const useTerritoryLookup = (digits: string): TerritoryLookupState => {
  const [settledDigits, setSettledDigits] = useState(digits)

  useEffect(() => {
    if (digits === settledDigits) return
    const timer = setTimeout(
      () => setSettledDigits(digits),
      TERRITORY_LOOKUP_DEBOUNCE_MS
    )
    return () => clearTimeout(timer)
  }, [digits, settledDigits])

  const ready = settledDigits === digits && isValidSiret(digits)
  const { data, loading, error } = useQuery(TerritoryLookupDocument, {
    variables: { siret: settledDigits },
    skip: !ready,
    // The directory changes rarely: a SIRET already checked in this session is not asked again.
    fetchPolicy: 'cache-first',
  })

  return deriveTerritoryLookupState({
    digits,
    settledDigits,
    loading,
    data: ready ? data?.territoryLookup : null,
    error: ready ? error : undefined,
  })
}
