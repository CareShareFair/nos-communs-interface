import type { TFunction } from 'i18next'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import type { UndoTarget } from './operationPlans'
import { operationsErrorText } from './operationsErrors'
import { runUndo, type UndoOutcome, undoReasons } from './operationUndo'
import { UndoToast } from './UndoToast'
import { useAdminOperationsAuth } from './useAdminOperationsAuth'

const T = 'toasts:admin.operations'

/** How long a toast offering « Annuler » stays: long enough to read it and change one's mind. */
export const UNDO_TOAST_MS = 12_000

/**
 * What an undo did, in one line: « N sur M annulées » and why the others were not, or the
 * reason nothing was; `tone` says how it went (all, part, nothing).
 */
export function undoOutcomeText(
  outcome: UndoOutcome,
  t: TFunction
): { text: string; tone: 'success' | 'warning' | 'error' } {
  const { report } = outcome
  if (!report || report.total === 0)
    return {
      text: operationsErrorText(outcome.error, t) ?? t(`${T}.undo.error`),
      tone: 'error',
    }
  const done = t(`${T}.undo.done`, {
    count: report.undone,
    undone: report.undone,
    total: report.total,
  })
  if (report.undone === report.total && outcome.failures === 0)
    return { text: done, tone: 'success' }
  const reasons = undoReasons(report, t)
  return {
    text: reasons.length > 0 ? `${done} ${reasons.join(' · ')}` : done,
    tone: report.undone > 0 ? 'warning' : 'error',
  }
}

/**
 * Undo, with its toast (`undoOutcomeText`; none when `quiet`, for a caller that shows it
 * itself). `onUndone` runs once something was undone (the caller refreshes its list).
 */
export function useOperationUndo(
  onUndone?: () => void,
  { fetchImpl }: { fetchImpl?: typeof fetch } = {}
) {
  const { t } = useTranslation()
  const authOf = useAdminOperationsAuth()

  const undo = useCallback(
    async (
      target: UndoTarget,
      { quiet = false }: { quiet?: boolean } = {}
    ): Promise<UndoOutcome> => {
      const outcome = await runUndo(target, authOf(), fetchImpl)
      if (!quiet) {
        const { text, tone } = undoOutcomeText(outcome, t)
        toast[tone](text)
      }
      if (outcome.report && outcome.report.undone > 0) onUndone?.()
      return outcome
    },
    [authOf, onUndone, t, fetchImpl]
  )

  /** A success toast; with « Annuler » when something applied can be undone. */
  const notifyApplied = useCallback(
    (message: string, target: UndoTarget | null) => {
      if (!target) {
        toast.success(message)
        return
      }
      toast.success(
        ({ closeToast }) => (
          <UndoToast
            message={message}
            undoLabel={t(`${T}.undo.button`)}
            onUndo={() => undo(target)}
            closeToast={closeToast}
          />
        ),
        { autoClose: UNDO_TOAST_MS, closeOnClick: false }
      )
    },
    [t, undo]
  )

  return { undo, notifyApplied }
}
