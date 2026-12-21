import { useTranslation } from 'react-i18next'

import type { FacetToggles } from '../searchFacets'
import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { CriteriaFacet } from './CriteriaFacet'
import { audienceCriteria } from './criteriaFacets'

type Props = {
  state: Pick<SearchState, 'forcommunities' | 'formembers'>
  toggles: FacetToggles | null
  updateSearch: UpdateSearch
}

/**
 * "Open to", acting for a community or a network: what its communities lend as structures, or
 * to their members. Both checked, what is open to both.
 */
export const AudienceFacet = ({ state, toggles, updateSearch }: Props) => {
  const { t } = useTranslation()

  return (
    <CriteriaFacet
      title={t('pooling.search.v2.facets.audience.label')}
      items={audienceCriteria(state, toggles)}
      labelOf={(key) =>
        key === 'forcommunities'
          ? t('pooling.search.v2.facets.audience.communities')
          : t('pooling.search.v2.facets.audience.members')
      }
      updateSearch={updateSearch}
    />
  )
}
