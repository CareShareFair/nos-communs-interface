import { Button, Container, Stack, Text } from '@chakra-ui/react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { useSearchParams } from '@/routing'

import type { JournalActor } from '../operations/adminOperationsApi'
import { useOperationUndo } from '../operations/useOperationUndo'
import { JournalFilterBar } from './JournalFilterBar'
import { JournalGroupView, type JournalLineActions } from './JournalGroupView'
import {
  filtersOf,
  groupEntries,
  type JournalFilters,
  withFilters,
} from './journalModel'
import { useAdminJournal } from './useAdminJournal'

const T = 'admin:journal'

/**
 * `/admin/journal`: every admin action, newest first, whatever its origin (manual, assistant,
 * MCP, rule). Filters live in the URL, so that a link (from a record, a toast) opens the
 * journal already filtered; the lines of one batch are shown together, and a line or a batch
 * still undoable offers « Annuler ».
 */
export function AdminJournalPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => filtersOf(params), [params])
  const journal = useAdminJournal(filters)
  const groups = useMemo(() => groupEntries(journal.entries), [journal.entries])
  const [pending, setPending] = useState<string | null>(null)
  const { undo } = useOperationUndo(journal.reload)

  const setFilters = useCallback(
    (next: JournalFilters) =>
      setParams(withFilters(params, next), { replace: true }),
    [params, setParams]
  )
  const actorName =
    journal.entries.find((entry) => entry.actor?.id === filters.actor)?.actor
      ?.name ?? null

  const run = useCallback(
    async (key: string, target: Parameters<typeof undo>[0]) => {
      setPending(key)
      try {
        await undo(target)
      } finally {
        setPending(null)
      }
    },
    [undo]
  )
  const actions: JournalLineActions = {
    pending,
    onUndoLine: (id) =>
      void run(`line:${id}`, { batchIds: [], journalIds: [id] }),
    onUndoBatch: (batchId) =>
      void run(`batch:${batchId}`, { batchIds: [batchId], journalIds: [] }),
    onActor: (actor: JournalActor) =>
      setFilters({ ...filters, actor: actor.id }),
  }

  return (
    <>
      <Meta title={t(`${T}.title`)} />
      <AdminPageHeader title={t(`${T}.title`)} subtitle={t(`${T}.subtitle`)} />
      <Container maxW="full" py="6">
        <Stack gap="4">
          <JournalFilterBar
            filters={filters}
            onChange={setFilters}
            actorName={actorName}
          />
          {journal.error && (
            <Text color="fg.error" role="alert">
              {t(`${T}.error`)}
            </Text>
          )}
          {groups.length === 0 ? (
            <Text color="fg.muted" aria-live="polite">
              {journal.loading ? t('global:loading') : t(`${T}.empty`)}
            </Text>
          ) : (
            <Stack gap="0" aria-busy={journal.loading}>
              {groups.map((group) => (
                <JournalGroupView
                  key={group.key}
                  group={group}
                  actions={actions}
                />
              ))}
            </Stack>
          )}
          {journal.nextCursor && (
            <Button
              alignSelf="center"
              variant="outline"
              size="sm"
              loading={journal.loadingMore}
              onClick={() => void journal.loadMore()}
            >
              {t(`${T}.more`)}
            </Button>
          )}
        </Stack>
      </Container>
    </>
  )
}
