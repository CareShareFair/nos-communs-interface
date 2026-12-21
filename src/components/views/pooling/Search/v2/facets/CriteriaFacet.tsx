import { Stack } from '@chakra-ui/react'
import type { ReactNode } from 'react'

import type { UpdateSearch } from '../useTrackedSearchParams'
import type { CriterionItem, CriterionKey } from './criteriaFacets'
import { FacetCheckbox } from './FacetOption'
import { useFacetHeading } from './FacetSectionContext'

type Props = {
  title: string
  items: CriterionItem[]
  labelOf: (key: CriterionKey) => string
  updateSearch: UpdateSearch
  /** Below the boxes (the daily budget of the price section). */
  children?: ReactNode
}

/**
 * A facet section of on/off criteria: a heading, then one checkbox per criterion with the
 * number of results turning it on would list. Shared by the price, relation and other
 * criteria sections.
 */
export const CriteriaFacet = ({
  title,
  items,
  labelOf,
  updateSearch,
  children,
}: Props) => {
  const { headingId, heading } = useFacetHeading(title)

  return (
    <Stack as="section" gap={1} aria-labelledby={headingId}>
      {heading}
      {items.map((item) => (
        <FacetCheckbox
          key={item.key}
          label={labelOf(item.key)}
          count={item.count}
          checked={item.checked}
          onToggle={() => updateSearch(item.toggle)}
        />
      ))}
      {children}
    </Stack>
  )
}
