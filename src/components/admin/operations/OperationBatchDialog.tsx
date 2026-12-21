import {
  Button,
  Dialog,
  HStack,
  Portal,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'

import type { AppliedRequest } from './operationBatch'
import {
  appliedRows,
  type OperationRequest,
  type RowOutcome,
  type UndoTarget,
  undoTargetOf,
} from './operationPlans'
import { OutcomeRows, StagedRows } from './OperationRows'
import { useOperationBatch } from './useOperationBatch'
import { undoOutcomeText, useOperationUndo } from './useOperationUndo'

const T = 'admin:operations'

/** Red for an action that cuts an access, orange for one that hides a record, blue otherwise. */
const PALETTES: Record<string, string> = {
  'user.disable': 'red',
  'material.pause': 'orange',
}

/**
 * Confirms an action on one row or many through `/admin/operations`: it stages the request
 * first and shows, before anything is written, what will change for each row and the rows the
 * server refuses with their reasons; « Appliquer » sends the others, then the dialog reports
 * row by row. A single row applied closes the dialog at once and a toast says it, with
 * « Annuler » when the line can be undone. Several rows keep the summary open, modal: its own
 * « Annuler » undoes the batch and says « N sur M annulées » in place (a toast's button could not
 * be reached behind it).
 */
export function OperationBatchDialog({
  request,
  onClose,
  onApplied,
  onUndone,
  fetchImpl,
}: {
  request: OperationRequest | null
  onClose: () => void
  /** Runs after an application, with each row's outcome (to refresh, to deselect). */
  onApplied?: (outcomes: readonly RowOutcome[]) => void
  /** Runs once an undo from the toast changed something. */
  onUndone?: () => void
  fetchImpl?: typeof fetch
}) {
  const { t } = useTranslation()
  const { notifyApplied, undo } = useOperationUndo(onUndone, { fetchImpl })
  // The texts keep the last request while the dialog fades out once closed (`request` null).
  const [shown, setShown] = useState(request)
  // What the summary's « Annuler » undoes, then what it did; both forgotten with a new request.
  const [undoTarget, setUndoTarget] = useState<UndoTarget | null>(null)
  const [undoing, setUndoing] = useState(false)
  const [undone, setUndone] = useState<ReturnType<
    typeof undoOutcomeText
  > | null>(null)
  if (request && request !== shown) {
    setShown(request)
    setUndoTarget(null)
    setUndone(null)
  }
  const op = shown?.op ?? ''
  const count = shown?.targets.length ?? 0
  const name = shown?.targets[0]?.label ?? ''

  const handleApplied = useCallback(
    ({ outcomes, batchIds }: AppliedRequest) => {
      const applied = appliedRows(outcomes).length
      const single = outcomes.length === 1 && applied === 1
      if (single)
        notifyApplied(
          t(`toasts:admin.operations.applied.${op}`, { count: applied, name }),
          undoTargetOf(batchIds, outcomes)
        )
      else setUndoTarget(undoTargetOf(batchIds, outcomes))
      onApplied?.(outcomes)
      if (single) onClose()
    },
    [notifyApplied, t, op, name, onApplied, onClose]
  )
  const undoBatch = async () => {
    if (!undoTarget) return
    setUndoing(true)
    try {
      setUndone(undoOutcomeText(await undo(undoTarget, { quiet: true }), t))
    } finally {
      setUndoing(false)
    }
  }
  const batch = useOperationBatch(request, handleApplied, { fetchImpl })
  const busy = batch.phase === 'applying'
  const ready = batch.rows.filter((row) => !row.blocked).length
  const finished = batch.phase === 'done'
  // While staging, the button names the rows asked for; then those nothing blocks.
  const confirmCount = batch.phase === 'staging' ? count : ready

  return (
    <Dialog.Root
      placement="center"
      role="alertdialog"
      open={request !== null}
      closeOnEscape={!busy && !undoing}
      closeOnInteractOutside={!busy && !undoing}
      onOpenChange={(details) =>
        !details.open && !busy && !undoing && onClose()
      }
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {batch.phase === 'done'
                  ? t(`${T}.summary.title`)
                  : t(`${T}.ops.${op}.title`, { count, name })}
              </Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="4">
                {!finished && batch.phase !== 'error' && (
                  <Dialog.Description>
                    {t(`${T}.ops.${op}.body`, { count, name })}
                  </Dialog.Description>
                )}
                {batch.phase === 'staging' && (
                  <HStack gap="2" color="fg.muted" aria-live="polite">
                    <Spinner size="sm" />
                    <Text>{t(`${T}.review.staging`)}</Text>
                  </HStack>
                )}
                {(batch.phase === 'review' || busy) && (
                  <StagedRows rows={batch.rows} />
                )}
                {batch.phase === 'done' && (
                  <OutcomeRows outcomes={batch.outcomes} />
                )}
                {finished && undone && (
                  <Text
                    role={undone.tone === 'error' ? 'alert' : 'status'}
                    color={
                      undone.tone === 'success'
                        ? 'fg.success'
                        : undone.tone === 'warning'
                          ? 'fg.warning'
                          : 'fg.error'
                    }
                  >
                    {undone.text}
                  </Text>
                )}
                {batch.phase === 'error' && (
                  <Text color="fg.error" role="alert">
                    {batch.error ?? t(`${T}.error`)}
                  </Text>
                )}
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              {finished ? (
                <>
                  {undoTarget && !undone && (
                    <Button
                      variant="outline"
                      loading={undoing}
                      onClick={() => void undoBatch()}
                    >
                      {t('toasts:admin.operations.undo.button')}
                    </Button>
                  )}
                  <Button onClick={onClose} disabled={undoing}>
                    {t('admin:list.bulk.close')}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" onClick={onClose} disabled={busy}>
                    {t('global:cancel')}
                  </Button>
                  <Button
                    colorPalette={PALETTES[op] ?? 'blue'}
                    onClick={() => void batch.apply()}
                    loading={busy}
                    disabled={batch.phase !== 'review' || ready === 0}
                  >
                    {t(`${T}.ops.${op}.confirm`, { count: confirmCount, name })}
                  </Button>
                </>
              )}
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
