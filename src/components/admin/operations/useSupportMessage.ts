import { useCallback, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { applyOperations } from './adminOperationsApi'
import { recordKeyOf, targetKeyOf } from './operationPlans'
import { outcomeText } from './OperationRows'
import { operationsErrorText } from './operationsErrors'
import { useAdminOperationsAuth } from './useAdminOperationsAuth'

const T = 'toasts:admin.operations'

/** The support operations that send an admin's free text to a record's people. */
export type SupportMessageOperation =
  'booking.message_parties' | 'community.message_admins'

/**
 * « Écrire aux parties » of a booking, « Écrire aux gestionnaires » of a community: one step,
 * applied at once (there is nothing to undo). The message travels as the step's input and is
 * never put in a translated string. `toastKey` names the toasts (`<key>.sent`, `<key>.error`).
 */
export function useSupportMessage(
  op: SupportMessageOperation,
  toastKey: string,
  onSent: () => void
) {
  const { t } = useTranslation()
  const authOf = useAdminOperationsAuth()
  const [sending, setSending] = useState(false)

  const send = useCallback(
    async (targetId: string, message: string): Promise<boolean> => {
      const text = message.trim()
      if (text === '') return false
      setSending(true)
      try {
        const { report } = await applyOperations(
          {
            steps: [
              {
                id: 't1',
                op,
                input: {
                  [targetKeyOf(op)]: recordKeyOf(targetId),
                  message: text,
                },
              },
            ],
          },
          authOf(),
          // No staged display, so no fingerprints: the step is checked as it is applied.
          { stepIds: ['t1'] }
        )
        const line = report.steps.find((step) => step.id === 't1')
        if (line?.status === 'applied') {
          toast.success(t(`${T}.${toastKey}.sent`))
          onSent()
          return true
        }
        toast.error(
          line
            ? outcomeText(
                {
                  target: { id: targetId, label: '' },
                  stepId: line.id,
                  status: line.status,
                  reason: line.reason,
                  message: line.message,
                  journalId: null,
                  undoable: false,
                },
                t
              )
            : t(`${T}.${toastKey}.error`)
        )
        return false
      } catch (error) {
        toast.error(
          operationsErrorText(error, t) ?? t(`${T}.${toastKey}.error`)
        )
        return false
      } finally {
        setSending(false)
      }
    },
    [authOf, onSent, t, op, toastKey]
  )

  return { send, sending }
}
