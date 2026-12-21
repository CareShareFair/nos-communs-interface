import { Button, Text } from '@chakra-ui/react'
import { useCallback, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuUserCheck, LuUserX } from 'react-icons/lu'

import { SELECTION_CAP } from '@/components/admin/list/selection/selection'
import type { ListSelectionApi } from '@/components/admin/list/selection/useListSelection'
import { BulkActionBar } from '@/components/molecules/ActionBar/BulkActionBar'

import { OperationBatchDialog } from '../operations/OperationBatchDialog'
import {
  appliedRows,
  type OperationRequest,
  type RowOutcome,
} from '../operations/operationPlans'
import { userStatusRequest } from './userOperations'

const T = 'admin:list.bulk'

/**
 * The bar of the users selected across pages and its two actions, « Activer » and
 * « Désactiver », through `/admin/operations` (`user.enable`, `user.disable`): the dialog shows
 * what staging found before anything is written. After a batch, the list and its tiles are
 * fetched again; the accounts done leave the selection (the refused ones stay, to be seen) once
 * the dialog closes: emptying the selection closes the bar, which would close the dialog stacked
 * over it before its summary is read.
 * The confirmation to open (`target`: true enables, false disables) is held by the page, so that
 * the palette opens it too; the selection is read once, when it opens.
 */
export function AdminUsersBulk({
  selection,
  onChanged,
  target,
  onTargetChange: setTarget,
}: {
  selection: ListSelectionApi
  onChanged: () => void
  target: boolean | null
  onTargetChange: (target: boolean | null) => void
}) {
  const { t } = useTranslation()
  const { deselect } = selection

  // The request of the dialog, taken from the selection when `target` changes.
  const [opened, setOpened] = useState<{
    target: boolean | null
    request: OperationRequest | null
  }>({ target: null, request: null })
  if (opened.target !== target)
    setOpened({
      target,
      request:
        target === null
          ? null
          : userStatusRequest(target, selection.selectedRows),
    })

  // The accounts done, to leave the selection when the dialog closes.
  const applied = useRef<string[]>([])
  const onApplied = useCallback(
    (outcomes: readonly RowOutcome[]) => {
      applied.current = appliedRows(outcomes).map(({ target: row }) => row.id)
      onChanged()
    },
    [onChanged]
  )
  const count = selection.count
  const close = useCallback(() => {
    deselect(applied.current)
    applied.current = []
    setTarget(null)
  }, [deselect, setTarget])

  return (
    <>
      <BulkActionBar
        selectedCount={count}
        selectionLabel={
          selection.offPage > 0
            ? t('admin:list.selection.countOffPage', {
                count,
                offPage: selection.offPage,
              })
            : t('admin:list.selection.count', { count })
        }
        onClearSelection={selection.clear}
        extraActions={
          <>
            {selection.capReached && (
              <Text fontSize="xs" color="fg.warning">
                {t('admin:list.selection.cap', { cap: SELECTION_CAP })}
              </Text>
            )}
            <Button size="sm" variant="outline" onClick={() => setTarget(true)}>
              <LuUserCheck aria-hidden />
              {t(`${T}.enableButton`)}
            </Button>
            <Button
              size="sm"
              variant="outline"
              colorPalette="red"
              onClick={() => setTarget(false)}
            >
              <LuUserX aria-hidden />
              {t(`${T}.disableButton`)}
            </Button>
          </>
        }
      />
      <OperationBatchDialog
        request={opened.request}
        onClose={close}
        onApplied={onApplied}
        onUndone={onChanged}
      />
    </>
  )
}
