import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

import type { SearchContextState } from '../context/useSearchContext'
import type { SearchState } from '../searchParams'
import {
  alertContextIri,
  criteriaCount,
  criteriaFromState,
  criteriaToJson,
  type SavedSearchCriteria,
} from './savedSearchCriteria'
import { criteriaRecap, defaultSearchName } from './savedSearchDraft'
import { useSavedSearchLabels } from './useSavedSearchLabels'

export type SavedSearchDraft = {
  criteria: SavedSearchCriteria
  /** What `createMaterialSearchAlert` takes. */
  criteriaJson: string
  contextIri: string | null
  /** The criteria as short labels, for the recap. */
  recap: string[]
  defaultName: string
  /** Number of criteria, for the telemetry. */
  filterCount: number
}

/**
 * The current search as a saved search in the making: its canonical criteria, its context
 * (the community in context when I administer it, see `alertContextIri`), its recap and the
 * name proposed for it. Shared by "save", "share" and the empty state's "create an alert",
 * which all save the same thing.
 */
export const useSavedSearchDraft = (
  state: SearchState,
  {
    contextIri: globalContextIri,
    contextCircle,
    administered,
  }: Pick<SearchContextState, 'contextIri' | 'contextCircle' | 'administered'>,
  categoryLabel: (slug: string) => string
): SavedSearchDraft => {
  const { t } = useTranslation()
  const contextIri = alertContextIri(globalContextIri, administered)
  const forName = contextIri ? (contextCircle?.name ?? null) : null
  const labels = useSavedSearchLabels({ categoryLabel, forName })

  return useMemo(() => {
    const criteria = criteriaFromState(state)

    return {
      criteria,
      criteriaJson: criteriaToJson(criteria),
      contextIri,
      recap: criteriaRecap(criteria, labels),
      defaultName: defaultSearchName(
        criteria,
        labels,
        t('pooling.search.v2.save.defaultName')
      ),
      filterCount: criteriaCount(criteria),
    }
  }, [state, contextIri, labels, t])
}
