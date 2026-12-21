import { useTranslation } from 'react-i18next'

import type { FacetToggles } from '../searchFacets'
import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { BudgetInput } from './BudgetInput'
import { CriteriaFacet } from './CriteriaFacet'
import { priceCriteria } from './criteriaFacets'

type Props = {
  state: Pick<SearchState, 'free' | 'budget'>
  toggles: FacetToggles | null
  updateSearch: UpdateSearch
}

/**
 * Price in the context of the search ("for whom"): free only, with its counter, and a daily
 * budget (free materials always fit in it).
 */
export const PriceFacet = ({ state, toggles, updateSearch }: Props) => {
  const { t } = useTranslation()

  return (
    <CriteriaFacet
      title={t('pooling.search.v2.facets.price.label')}
      items={priceCriteria(state, toggles)}
      labelOf={() => t('pooling.search.v2.facets.price.free')}
      updateSearch={updateSearch}
    >
      <BudgetInput value={state.budget} updateSearch={updateSearch} />
    </CriteriaFacet>
  )
}
