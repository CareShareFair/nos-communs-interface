import { useMemo } from 'react'

import { SavedSearchChips } from '@/components/views/pooling/Search/v2/saved/SavedSearchChips'
import {
  circleSlugFromIri,
  parseCriteriaJson,
} from '@/components/views/pooling/Search/v2/saved/savedSearchCriteria'
import { criteriaRecap } from '@/components/views/pooling/Search/v2/saved/savedSearchDraft'
import { useSavedSearchLabels } from '@/components/views/pooling/Search/v2/saved/useSavedSearchLabels'
import type { SearchAlertFragment } from '@/graphql/api/generated'

type Props = {
  alert: Pick<SearchAlertFragment, 'criteriaJson' | 'contextIri'>
  size?: 'sm' | 'md'
  justify?: 'flex-start' | 'center'
}

/** The criteria of a saved search as chips, with "for <circle>" when it has a context. */
export const SavedSearchCriteriaChips = ({
  alert,
  size = 'sm',
  justify,
}: Props) => {
  const base = useSavedSearchLabels()
  const forSlug = circleSlugFromIri(alert.contextIri)
  const labels = useMemo(
    () => ({
      ...base,
      forName: forSlug ? base.whereLabel(`c:${forSlug}`) : null,
    }),
    [base, forSlug]
  )
  const recap = useMemo(
    () => criteriaRecap(parseCriteriaJson(alert.criteriaJson), labels),
    [alert.criteriaJson, labels]
  )

  return <SavedSearchChips recap={recap} size={size} justify={justify} />
}
