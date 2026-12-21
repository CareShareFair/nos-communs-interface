import { Accordion, Stack, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuBoxes,
  LuCalendarDays,
  LuLayers,
  LuListChecks,
  LuMapPin,
  LuShapes,
  LuTag,
} from 'react-icons/lu'

import type { SearchContextState } from '../context/useSearchContext'
import type { SearchState } from '../searchParams'
import type { SearchFacetsResult } from '../useSearchFacets'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { AudienceFacet } from './AudienceFacet'
import { CategoryFacet } from './CategoryFacet'
import { toggleCategory } from './categoryTree'
import { DatesFacet } from './DatesFacet'
import { DistanceFacet, type DistanceFacetGeo } from './DistanceFacet'
import { FacetAccordionItem } from './FacetAccordionItem'
import { FacetSubsection } from './FacetSectionContext'
import type { FacetSectionKey } from './facetSectionModel'
import { OtherFacet } from './OtherFacet'
import { PriceFacet } from './PriceFacet'
import { QuantityFacet } from './QuantityFacet'
import { RelationFacet } from './RelationFacet'
import { useFacetSectionsOpen } from './useFacetSectionsOpen'
import { WhereFacet } from './WhereFacet'

export type FacetSectionsProps = {
  state: SearchState
  updateSearch: UpdateSearch
  context: Pick<SearchContextState, 'lockedNetwork' | 'actsForACommunity'>
  facets: SearchFacetsResult
  categoryLabel: (slug: string) => string
  /** Origins and map area of the distance section; none, no distance section. */
  distance?: DistanceFacetGeo
  /** Side padding of the container: the sections bleed through it, edge to edge. */
  bleed?: number
}

/** Translation key (under `facets.`) of each section's title. */
const SECTION_TITLES: Record<FacetSectionKey, string> = {
  dates: 'dates.label',
  quantity: 'quantity.label',
  price: 'price.label',
  distance: 'distance.label',
  categories: 'categories.label',
  other: 'other.label',
  scope: 'sections.scope',
}

/**
 * The facet sections, shared by the desktop column and the mobile sheet, each collapsible
 * (`useFacetSectionsOpen`): the dates and the quantity first (an indication on each result,
 * never a filter), the price, the distance, the categories, the other criteria (with my link to
 * the material and, acting for a community, who it is open to), and last the scope — "where I search": narrowing it is the rarest move, and
 * the global context already sets it (COM-269). While new counters load, the
 * previous ones stay (`useSearchFacets`).
 */
export const FacetSections = ({
  state,
  updateSearch,
  context,
  facets,
  categoryLabel,
  distance,
  bleed = 0,
}: FacetSectionsProps) => {
  const { t } = useTranslation()
  const categories = facets.facets?.categories ?? null
  const toggles = facets.facets?.toggles ?? null
  const criteriaProps = { state, toggles, updateSearch }
  const sections = useFacetSectionsOpen(state, context.actsForACommunity)

  const onToggleCategory = (slug: string) => {
    const next = toggleCategory(state.cat, slug, categories ?? [])
    updateSearch({ cat: next.length > 0 ? next : null })
  }

  const icon = { size: 18, 'aria-hidden': true } as const
  const section = (key: FacetSectionKey, icons: ReactNode) => ({
    value: key,
    title: t(`pooling.search.v2.facets.${SECTION_TITLES[key]}`),
    icon: icons,
    activeCount: sections.active[key],
    inset: bleed,
  })

  return (
    <Stack gap={3} aria-busy={facets.loading}>
      {facets.degraded && (
        <Text textStyle="sm" color="fg.muted">
          {t('pooling.search.v2.facets.unavailable')}
        </Text>
      )}
      <Accordion.Root
        multiple
        variant="plain"
        value={sections.open}
        onValueChange={({ value }) => sections.onOpenChange(value)}
        // Auto width: a full width would only shift the bled sections, not widen them.
        width="auto"
        mx={-bleed}
        borderTopWidth="1px"
        borderColor="border"
      >
        <FacetAccordionItem {...section('dates', <LuCalendarDays {...icon} />)}>
          <DatesFacet state={state} updateSearch={updateSearch} />
        </FacetAccordionItem>
        <FacetAccordionItem {...section('quantity', <LuBoxes {...icon} />)}>
          <QuantityFacet state={state} updateSearch={updateSearch} />
        </FacetAccordionItem>
        <FacetAccordionItem {...section('price', <LuTag {...icon} />)}>
          <PriceFacet {...criteriaProps} />
        </FacetAccordionItem>
        {distance && (
          <FacetAccordionItem {...section('distance', <LuMapPin {...icon} />)}>
            <DistanceFacet
              state={state}
              updateSearch={updateSearch}
              geo={distance}
            />
          </FacetAccordionItem>
        )}
        <FacetAccordionItem {...section('categories', <LuShapes {...icon} />)}>
          <CategoryFacet
            categories={categories}
            selected={state.cat}
            labelOf={categoryLabel}
            loading={facets.loading}
            onToggle={onToggleCategory}
          />
        </FacetAccordionItem>
        <FacetAccordionItem {...section('other', <LuListChecks {...icon} />)}>
          <Stack gap={4}>
            <OtherFacet {...criteriaProps} />
            <FacetSubsection>
              <RelationFacet {...criteriaProps} />
            </FacetSubsection>
            {context.actsForACommunity && (
              <FacetSubsection>
                <AudienceFacet {...criteriaProps} />
              </FacetSubsection>
            )}
          </Stack>
        </FacetAccordionItem>
        <FacetAccordionItem {...section('scope', <LuLayers {...icon} />)}>
          <WhereFacet
            state={state}
            updateSearch={updateSearch}
            context={context}
            facets={facets}
          />
        </FacetAccordionItem>
      </Accordion.Root>
    </Stack>
  )
}
