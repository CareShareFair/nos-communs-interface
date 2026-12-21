import { useQuery } from '@apollo/client/react'
import { Stack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBellRing, LuCheck } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  CreateAlertFromSearchSavedSearchesDocument,
  type SearchAlertFragment,
} from '@/graphql/api/generated'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

import { stateActionProps, StateMessage } from '../states/StateMessage'
import { SavedSearchChips } from './SavedSearchChips'
import { isSameSavedSearch } from './savedSearchCriteria'
import { SaveSearchDialog } from './SaveSearchDialog'
import type { SavedSearchDraft } from './useSavedSearchDraft'

type Props = {
  draft: SavedSearchDraft
  /**
   * The alert the results query found by name: a candidate only, kept when it saves this very
   * search (see `isSameSavedSearch`).
   */
  existing?: SearchAlertFragment
}

const KEY = 'pooling.search.v2.alert'

/**
 * The empty state's way out: an alert carrying every criterion of the search (the saved
 * search with `alertEnabled`), instead of the former alert on the typed words alone. Once
 * saved, the card says so and links to "my searches".
 *
 * "Saved" means a saved search with the same criteria and the same context as this one,
 * among the member's saved searches, never one that merely bears its words as a name: a
 * search saved from here is named after its chips, and an alert named after the words alone
 * does not cover the other criteria. `no-cache`: a search saved a moment ago must show.
 */
export const CreateAlertFromSearch = ({ draft, existing }: Props) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  // Saved from here, for the search it was saved from: it stands until the criteria change,
  // even if the API spelled them back otherwise.
  const [created, setCreated] = useState<{
    alert: SearchAlertFragment
    for: string
  }>()
  const draftKey = JSON.stringify([draft.criteriaJson, draft.contextIri])
  // Alerts are their owner's whatever the context the request stands in (the API filters
  // them on the signed-in user), so the global context header is all it takes.
  const { data } = useQuery(CreateAlertFromSearchSavedSearchesDocument, {
    fetchPolicy: 'no-cache',
  })
  const saved =
    created?.for === draftKey
      ? created.alert
      : [
          existing,
          ...(data?.materialSearchAlerts?.edges ?? []).map(
            (edge) => edge?.node
          ),
        ].find(
          (alert): alert is SearchAlertFragment =>
            !!alert && isSameSavedSearch(alert, draft)
        )

  if (saved) {
    return (
      <StateMessage
        tone="brand"
        icon={<LuCheck />}
        title={t(`${KEY}.created.title`)}
        description={t(`${KEY}.created.description`, { name: saved.name })}
      >
        <Button {...stateActionProps()} asChild>
          <Link to={PoolingRoutes.MyAlerts}>{t(`${KEY}.created.list`)}</Link>
        </Button>
      </StateMessage>
    )
  }

  return (
    <>
      <StateMessage
        tone="brand"
        icon={<LuBellRing />}
        title={t(`${KEY}.title`)}
        description={t(`${KEY}.description`)}
      >
        <Stack gap={3} align="center">
          <Text textStyle="xs" fontWeight="bold" color="fg.muted">
            {t(`${KEY}.recap`)}
          </Text>
          <SavedSearchChips recap={draft.recap} size="sm" justify="center" />
          <Button {...stateActionProps(true)} onClick={() => setOpen(true)}>
            <LuBellRing aria-hidden />
            {t(`${KEY}.button`)}
          </Button>
        </Stack>
      </StateMessage>
      <SaveSearchDialog
        open={open}
        onClose={() => setOpen(false)}
        draft={draft}
        defaultAlertEnabled
        source="empty_state"
        onSaved={(alert) => setCreated({ alert, for: draftKey })}
      />
    </>
  )
}
