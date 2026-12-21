import { HStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSearchX } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { SearchAlertFragment } from '@/graphql/api/generated'

import { emptyStateActions } from '../emptyStateActions'
import { CreateAlertFromSearch } from '../saved/CreateAlertFromSearch'
import type { SavedSearchDraft } from '../saved/useSavedSearchDraft'
import type { SearchState } from '../searchParams'
import type { UpdateSearch } from '../useTrackedSearchParams'
import { stateActionProps, StateMessage } from './StateMessage'

type Props = {
  state: SearchState
  /** URL keys the API received (see `emptyStateActions`). */
  applied: ReadonlySet<keyof SearchState>
  updateSearch: UpdateSearch
  /** The search as a saved search in the making: what the alert is created from. */
  draft: SavedSearchDraft
  /** An alert already saved under this search's words, from the results query. */
  alert?: SearchAlertFragment
  /** The API counts results the page could not show: offer to reload instead. */
  stale?: boolean
  onRetry: () => void
}

const StaleResults = ({
  page,
  onRetry,
  onFirstPage,
}: {
  page: number
  onRetry: () => void
  onFirstPage: () => void
}) => {
  const { t } = useTranslation()

  return (
    <StateMessage
      tone="brand"
      icon="↻"
      title={t('pooling.search.v2.stale.title')}
      description={t('pooling.search.v2.stale.description')}
    >
      <HStack gap={2} wrap="wrap" justify="center">
        <Button {...stateActionProps(true)} onClick={onRetry}>
          {t('pooling.search.v2.stale.retry')}
        </Button>
        {page > 1 && (
          <Button {...stateActionProps()} onClick={onFirstPage}>
            {t('pooling.search.v2.stale.firstPage')}
          </Button>
        )}
      </HStack>
    </StateMessage>
  )
}

/**
 * No result: one button per criterion that narrowed the search (as sent to the API), then
 * "create an alert" on every criterion of the search (`CreateAlertFromSearch`).
 */
export const SearchEmptyState = ({
  state,
  applied,
  updateSearch,
  draft,
  alert,
  stale = false,
  onRetry,
}: Props) => {
  const { t } = useTranslation()

  if (stale) {
    return (
      <StaleResults
        page={state.page}
        onRetry={onRetry}
        onFirstPage={() => updateSearch({ page: null })}
      />
    )
  }

  const actions = emptyStateActions(state, applied)

  return (
    <>
      {actions.length > 0 && (
        <StateMessage
          tone="brand"
          icon={<LuSearchX />}
          title={t('pooling.search.v2.empty.title')}
          description={t('pooling.search.v2.empty.description')}
          pb={0}
        >
          <HStack gap={2} wrap="wrap" justify="center">
            {actions.map((action) => (
              <Button
                key={action.id}
                {...stateActionProps()}
                onClick={() => updateSearch(action.patch)}
              >
                {t(`pooling.search.v2.empty.actions.${action.id}`, {
                  ...action.labelValues,
                })}
              </Button>
            ))}
          </HStack>
        </StateMessage>
      )}
      <CreateAlertFromSearch draft={draft} existing={alert} />
    </>
  )
}
