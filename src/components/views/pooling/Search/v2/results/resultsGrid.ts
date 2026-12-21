import type { SearchView } from '../searchParams'

/**
 * Layout of the result rows: one column on phones, then as many ~20rem columns as fit (two at
 * 1280 px beside the facets).
 */
export const resultsGridProps = {
  display: 'grid',
  gridTemplateColumns: {
    base: 'minmax(0, 1fr)',
    md: 'repeat(auto-fill, minmax(min(100%, 20rem), 1fr))',
  },
  gap: 3,
} as const

/** `view=map`: one row per line, in the column beside the map (or the sheet over it). */
export const resultsColumnProps = {
  display: 'grid',
  gridTemplateColumns: 'minmax(0, 1fr)',
  gap: 3,
} as const

/** Layout of the rows for a view. */
export const resultsLayoutProps = (view: SearchView) =>
  view === 'map' ? resultsColumnProps : resultsGridProps
