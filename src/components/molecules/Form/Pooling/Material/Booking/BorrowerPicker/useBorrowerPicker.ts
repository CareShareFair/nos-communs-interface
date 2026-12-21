import { useState } from 'react'

import type { BorrowerSelection } from './types'

export function useBorrowerPicker() {
  const [borrower, setBorrower] = useState<BorrowerSelection>({ type: 'self' })

  return {
    borrower,
    setBorrower,
  }
}
