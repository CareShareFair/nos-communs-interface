import { useBreakpointValue } from '@chakra-ui/react'
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'

import { SortSelect } from './context/SortSelect'
import {
  useLegacyForRemoval,
  useSearchContext,
  useWhereCorrection,
} from './context/useSearchContext'
import { ActiveFilterChips } from './facets/ActiveFilterChips'
import { FacetsColumn } from './facets/FacetsColumn'
import { FacetsSheet } from './facets/FacetsSheet'
import { useActiveFilters } from './facets/useActiveFilters'
import { AROUND_MAP, isMapArea } from './geoArgs'
import { DesktopSearchLayout } from './layout/DesktopSearchLayout'
import { SHEET_FOLDED_HEIGHT } from './layout/MobileMapSheet'
import { MobileSearchLayout } from './layout/MobileSearchLayout'
import { LazySearchMap } from './map/LazySearchMap'
import { createHoverStore, HoverSyncContext } from './map/useHoverSync'
import {
  MaterialLinkContext,
  useSearchMaterialLinkCriteria,
} from './materialLink'
import { SearchPreviewDrawer } from './preview/SearchPreviewDrawer'
import { useSearchPreview } from './preview/useSearchPreview'
import { ResultsCount } from './results/ResultsCount'
import type { SearchResultMaterial } from './results/SearchResultRow'
import {
  AvailabilityContext,
  useResultsAvailability,
} from './results/useAvailabilityBatch'
import { ViewSwitch } from './results/ViewSwitch'
import { SearchActions } from './saved/SearchActions'
import { useSavedSearchDraft } from './saved/useSavedSearchDraft'
import { SEARCH_PAGE_SIZE } from './searchArgs'
import { type SearchView, WHERE_CIRCLE_PREFIX } from './searchParams'
import { SearchResults } from './SearchResults'
import { NetworkSharingSuspendedNotice } from './states/NetworkSharingSuspendedNotice'
import { StockNeed } from './stock/StockNeed'
import { useStockCombination } from './stock/useStockCombination'
import { useLegacyViewRedirect } from './useLegacyViewRedirect'
import { useSearchFacets } from './useSearchFacets'
import { useMapAreaTracking, useSearchGeo } from './useSearchGeo'
import { useSearchResults } from './useSearchResults'
import { useSearchVariables } from './useSearchVariables'
import { useTrackedSearchParams } from './useTrackedSearchParams'

/** Stable empty page: a new array on each render would redraw the map each time. */
const NO_MATERIALS: SearchResultMaterial[] = []

/** Space kept clear around the pins on the mobile map: the folded sheet covers its bottom. */
const MOBILE_FIT_PADDING = {
  top: 48,
  bottom: SHEET_FOLDED_HEIGHT + 32,
  left: 72,
  right: 72,
}

/**
 * New material search (flag `new-search`), for signed-in members with a community — the
 * other cases keep their current screens (see `PoolingSearchRoute`). The URL is the single
 * source of truth: every criterion is read from and written to it.
 *
 * The search is made in the app's global context, the one picked in the menu (COM-269): the
 * Apollo middleware sends it with every request, nothing on the page overrides it, and a switch
 * from the menu keeps this URL and re-runs the search in the new context.
 *
 * Two views (`view=`): the grid of rows, or the map — rows beside a map of their pickup places
 * on desktop, a full-screen map under a sheet of rows on mobile. The former list and mixed
 * views of older links are read as these and rewritten in place. Rows and pins point at each
 * other (`useHoverSync`); the map's area can become the search's (`useSearchGeo`).
 */
export const SearchPage = () => {
  const { t } = useTranslation()
  const [state, updateSearch] = useTrackedSearchParams()
  useLegacyViewRedirect(
    useCallback(
      (view: SearchView) => updateSearch({ view }, { correction: true }),
      [updateSearch]
    )
  )
  useLegacyForRemoval(state.for, updateSearch)
  const context = useSearchContext()
  const { variables, applied: sent } = useSearchVariables(state, context)
  const facets = useSearchFacets(variables, context.contextIri)
  useWhereCorrection(state.in, context, facets.ignored, updateSearch)
  const geo = useSearchGeo(state, updateSearch, context, facets, sent)
  const applied = geo.applied
  const filters = useActiveFilters(
    state,
    applied,
    facets,
    updateSearch,
    geo.previousAround
  )
  const searched = useSearchResults(state, {
    variables,
    applied,
    contextIri: context.contextIri,
  })
  useMapAreaTracking(geo, state, searched)
  // Availability at the dates, as an indication on each row and pin (COM-272); under
  // "relevance", the results of the page that cover the need come first.
  const { availability, results } = useResultsAvailability(searched, state)
  const hoverStore = useMemo(createHoverStore, [])
  const preview = useSearchPreview(state.preview, updateSearch)
  // Links to a material carry the dates and quantity of the search (COM-274).
  const linkCriteria = useSearchMaterialLinkCriteria(state)
  const draft = useSavedSearchDraft(state, context, filters.categoryLabel)
  const isMobile = useBreakpointValue({ base: true, md: false })
  // Above the switch between grid and map, which mounts the list elsewhere (US-27).
  const stock = useStockCombination(state, {
    variables,
    resultsStatus: results.status,
    contextIri: context.contextIri,
  })
  const facetProps = {
    state,
    updateSearch,
    context,
    facets,
    categoryLabel: filters.categoryLabel,
    distance: {
      origins: geo.origins,
      searchArea: geo.searchArea,
      visibleArea: geo.visibleArea,
      hasViewport: geo.hasViewport,
      center: facets.center,
    },
  }
  const chipProps = {
    chips: filters.chips,
    onRemove: updateSearch,
    onClearAll: filters.clearAll,
  }
  const count = (
    <ResultsCount status={results.status} totalCount={results.totalCount} />
  )
  const list = (
    <MaterialLinkContext.Provider value={linkCriteria}>
      <AvailabilityContext.Provider value={availability}>
        <NetworkSharingSuspendedNotice />
        {/* How to gather the quantity looked for, one or several lenders (US-27). */}
        <StockNeed
          stock={stock}
          compact={state.view === 'map'}
          hits={results.materials}
          center={facets.center}
          origins={geo.origins}
          linkCriteria={linkCriteria}
          draft={draft}
          onOpenPreview={preview.open}
          isMobile={!!isMobile}
        />
        <SearchResults
          state={state}
          updateSearch={updateSearch}
          results={results}
          draft={draft}
          onOpenPreview={preview.open}
        />
      </AvailabilityContext.Provider>
    </MaterialLinkContext.Provider>
  )

  const onViewChange = (view: SearchView) => updateSearch({ view })
  // The seat of a community picked on the map: "where" becomes that community, and the area
  // of the map stops bounding the results (its material may lie outside the box searched),
  // as when its chip is removed (`activeFilters.ts`).
  const inMapArea = state.around === AROUND_MAP
  const hasBbox = state.bbox !== null
  const previousAround = geo.previousAround
  const onPickCircle = useCallback(
    (slug: string) =>
      updateSearch({
        in: [`${WHERE_CIRCLE_PREFIX}${slug}`],
        ...(inMapArea
          ? { bbox: null, around: previousAround }
          : hasBbox
            ? { bbox: null }
            : {}),
      }),
    [updateSearch, inMapArea, hasBbox, previousAround]
  )
  const countLabel =
    results.status === 'loading'
      ? t('pooling.search.v2.loading')
      : results.status === 'error'
        ? t('pooling.search.v2.error.title')
        : t('pooling.search.v2.count', { count: results.totalCount })
  const map =
    state.view === 'map' ? (
      <LazySearchMap
        materials={
          results.status === 'error' ? NO_MATERIALS : results.materials
        }
        firstPosition={(state.page - 1) * SEARCH_PAGE_SIZE + 1}
        availability={availability}
        selectedSlug={state.preview}
        fitToResults={!isMapArea(state)}
        fitPadding={isMobile ? MOBILE_FIT_PADDING : undefined}
        bottomCovered={isMobile}
        onOpenPreview={preview.open}
        area={isMapArea(state) ? state.bbox : null}
        onSearchArea={geo.searchArea}
        onViewport={geo.onViewport}
        onPickCircle={onPickCircle}
      />
    ) : null

  return (
    <HoverSyncContext.Provider value={hoverStore}>
      <Meta
        title={t('pooling.index.meta.title')}
        description={t('pooling.index.meta.description')}
      />
      {isMobile ? (
        <MobileSearchLayout
          chips={<ActiveFilterChips {...chipProps} layout="scroll" />}
          actions={<SearchActions draft={draft} layout="compact" />}
          filters={
            <FacetsSheet
              {...facetProps}
              activeCount={filters.chips.length}
              onClear={filters.clearAll}
            />
          }
          count={count}
          viewSwitch={
            <ViewSwitch
              value={state.view}
              onChange={onViewChange}
              layout="compact"
            />
          }
          list={list}
          map={map}
          countLabel={countLabel}
        />
      ) : (
        <DesktopSearchLayout
          sort={
            <SortSelect
              value={state.sort}
              onChange={(sort) => updateSearch({ sort })}
              withDistance={facets.center !== null}
            />
          }
          viewSwitch={<ViewSwitch value={state.view} onChange={onViewChange} />}
          count={count}
          chips={<ActiveFilterChips {...chipProps} />}
          actions={<SearchActions draft={draft} />}
          facets={<FacetsColumn {...facetProps} fill={map !== null} />}
          list={list}
          map={map}
        />
      )}
      <MaterialLinkContext.Provider value={linkCriteria}>
        <SearchPreviewDrawer
          preview={preview}
          requestContextIri={context.contextIri}
          forCircleName={context.contextCircle?.name ?? null}
          distance={
            results.materials.find((item) => item.slug === state.preview)
              ?.distance
          }
          isMobile={!!isMobile}
        />
      </MaterialLinkContext.Provider>
    </HoverSyncContext.Provider>
  )
}
