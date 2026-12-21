import { useState } from 'react'

import type { SearchState } from '../searchParams'
import {
  activeFiltersBySection,
  type FacetSectionKey,
  initialOpenSections,
  parseStoredSections,
  toStoredSections,
} from './facetSectionModel'

/** Where the device remembers the open sections (desktop column and mobile sheet alike). */
export const FACET_SECTIONS_STORAGE_KEY = 'communo.search.facetSections'

const readStored = () => {
  try {
    return parseStoredSections(
      window.localStorage.getItem(FACET_SECTIONS_STORAGE_KEY)
    )
  } catch {
    // Storage blocked (private window, previews): the defaults apply.
    return null
  }
}

const writeStored = (open: ReadonlyArray<string>) => {
  try {
    window.localStorage.setItem(
      FACET_SECTIONS_STORAGE_KEY,
      JSON.stringify(toStoredSections(open))
    )
  } catch {
    // Not remembered: the sections still open and close.
  }
}

/**
 * The open facet sections and the active filters of each. On mount, a section holding an
 * active filter opens, the others as the user last left them on this device (Dates and
 * Quantity on a first visit); a filter turned on later does not open its section (the counter
 * on its header tells it), so the column never jumps under the pointer.
 */
export const useFacetSectionsOpen = (
  state: SearchState,
  actsForACommunity = false
) => {
  const active = activeFiltersBySection(state, actsForACommunity)
  const [open, setOpen] = useState<FacetSectionKey[]>(() =>
    initialOpenSections(active, readStored())
  )

  const onOpenChange = (next: string[]) => {
    setOpen(next as FacetSectionKey[])
    writeStored(next)
  }

  return { open, onOpenChange, active }
}
