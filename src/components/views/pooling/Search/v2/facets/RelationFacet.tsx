import { useTranslation } from 'react-i18next'

import type { FacetToggles } from '../searchFacets'
import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { CriteriaFacet } from './CriteriaFacet'
import { relationCriteria } from './criteriaFacets'

type Props = {
  state: Pick<SearchState, 'hidemine' | 'comanaged'>
  toggles: FacetToggles | null
  updateSearch: UpdateSearch
}

/**
 * "My link to the material": hide mine (mine and those of the communities I administer, listed
 * by default), co-managed only.
 */
export const RelationFacet = ({ state, toggles, updateSearch }: Props) => {
  const { t } = useTranslation()

  return (
    <CriteriaFacet
      title={t('pooling.search.v2.facets.relation.label')}
      items={relationCriteria(state, toggles)}
      labelOf={(key) =>
        key === 'hidemine'
          ? t('pooling.search.v2.facets.relation.hideMine')
          : t('pooling.search.v2.facets.relation.coManaged')
      }
      updateSearch={updateSearch}
    />
  )
}
