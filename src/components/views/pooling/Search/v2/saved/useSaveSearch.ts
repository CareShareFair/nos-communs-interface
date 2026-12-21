import { useMutation } from '@apollo/client/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import {
  CreateSavedSearchDocument,
  type SearchAlertFragment,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'

import { useSearchTracking } from '../tracking'
import type { SavedSearchDraft } from './useSavedSearchDraft'

export type SaveSearchInput = Pick<
  SavedSearchDraft,
  'criteriaJson' | 'contextIri' | 'filterCount'
> & {
  name: string
  alertEnabled: boolean
  /** Where the save was asked from, for the telemetry. */
  source: 'toolbar' | 'empty_state' | 'stock_need'
}

/**
 * Saves the current search as a `MaterialSearchAlert` with its criteria, says so with a
 * toast and reports `search_saved`. Returns the saved alert, or `null` when the API refused.
 */
export const useSaveSearch = () => {
  const { t } = useTranslation()
  const track = useSearchTracking()
  const { captureException } = useTracking()
  const [create, { loading }] = useMutation(CreateSavedSearchDocument)

  const save = useCallback(
    async ({
      name,
      criteriaJson,
      contextIri,
      alertEnabled,
      filterCount,
      source,
    }: SaveSearchInput): Promise<SearchAlertFragment | null> => {
      try {
        const result = await create({
          variables: { name, criteriaJson, contextIri, alertEnabled },
          // "My searches" is the only cached list of alerts; the search itself is `no-cache`.
          refetchQueries: ['MyAlerts'],
        })
        const alert =
          result.data?.createMaterialSearchAlert?.materialSearchAlert ?? null
        if (!alert) {
          throw new Error('The saved search came back empty.')
        }
        track('search_saved', {
          alert_enabled: alertEnabled,
          filter_count: filterCount,
          source,
        })
        toast.success(t('toasts:pooling.search.v2.save.success'))

        return alert
      } catch (error) {
        captureException(error as Error)
        toast.error(t('toasts:pooling.search.v2.save.error'))

        return null
      }
    },
    [create, track, captureException, t]
  )

  return { save, saving: loading }
}
