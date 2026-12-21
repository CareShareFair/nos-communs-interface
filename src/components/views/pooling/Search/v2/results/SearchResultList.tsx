import { Box } from '@chakra-ui/react'

import type { SearchView } from '../searchParams'
import type { OpenPreview } from './resultRow'
import { resultsLayoutProps } from './resultsGrid'
import { type SearchResultMaterial, SearchResultRow } from './SearchResultRow'

type Props = {
  materials: SearchResultMaterial[]
  /** Rank of the first row in the whole result set (1-based), for the telemetry. */
  firstPosition?: number
  /** `map`: one row per line (the column beside the map); `grid` (the default): as many columns as fit. */
  view?: SearchView
  /** Slug of the result to put forward (`?highlight=`, from a saved-search notification). */
  highlightedSlug?: string | null
  onOpenPreview?: OpenPreview
}

/**
 * The results of a page, as compact rows: in columns for `grid` (the default), one per line
 * beside the map for `map`.
 */
export const SearchResultList = ({
  materials,
  firstPosition = 1,
  view = 'grid',
  highlightedSlug = null,
  onOpenPreview,
}: Props) => (
  <Box
    as="ul"
    role="list"
    listStyleType="none"
    m={0}
    p={0}
    data-view={view}
    {...resultsLayoutProps(view)}
  >
    {materials.map((material, index) => (
      <Box as="li" key={material.id} display="flex" minW={0}>
        <SearchResultRow
          material={material}
          position={firstPosition + index}
          highlighted={material.slug === highlightedSlug}
          onOpenPreview={onOpenPreview}
        />
      </Box>
    ))}
  </Box>
)
