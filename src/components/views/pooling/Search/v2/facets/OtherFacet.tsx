import { useTranslation } from 'react-i18next'

import type { FacetToggles } from '../searchFacets'
import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { CriteriaFacet } from './CriteriaFacet'
import { type CriterionKey, otherCriteria } from './criteriaFacets'

type Props = {
  state: Pick<SearchState, 'nodeposit' | 'photos' | 'new'>
  toggles: FacetToggles | null
  updateSearch: UpdateSearch
}

const LABELS: Partial<Record<CriterionKey, string>> = {
  nodeposit: 'pooling.search.v2.facets.other.nodeposit',
  photos: 'pooling.search.v2.facets.other.photos',
  new: 'pooling.search.v2.facets.other.new',
}

/** Other criteria: without deposit, with photos, added this month (last 30 days). */
export const OtherFacet = ({ state, toggles, updateSearch }: Props) => {
  const { t } = useTranslation()

  return (
    <CriteriaFacet
      title={t('pooling.search.v2.facets.other.label')}
      items={otherCriteria(state, toggles)}
      labelOf={(key) => t(LABELS[key] ?? key)}
      updateSearch={updateSearch}
    />
  )
}
