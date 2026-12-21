import { useState } from 'react'

import { type AvailabilityIndex, NO_AVAILABILITY } from './availabilityBatch'

type Settled = { index: AvailabilityIndex; idsKey: string }

const keyOf = (ids: ReadonlyArray<string>) => [...ids].sort().join('|')

/**
 * The availability the page is ordered by. While the answer for new dates or a new quantity is
 * on its way, it is the last answer for the same results: the rows and pins keep their place
 * instead of going back to the API's order and jumping again on the answer. Other results (a new
 * page, a new search) are not ordered by an answer about the previous ones.
 */
export const useSettledAvailability = (
  availability: AvailabilityIndex,
  ids: ReadonlyArray<string>
): AvailabilityIndex => {
  const idsKey = keyOf(ids)
  const [settled, setSettled] = useState<Settled>({
    index: NO_AVAILABILITY,
    idsKey: '',
  })

  if (
    !availability.pending &&
    (settled.index !== availability || settled.idsKey !== idsKey)
  ) {
    // Derived state, stored during the render (React's "previous value" pattern).
    setSettled({ index: availability, idsKey })
  }

  return availability.pending &&
    settled.index.active &&
    settled.idsKey === idsKey
    ? settled.index
    : availability
}
