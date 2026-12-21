import { Button, HStack, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuUndo2 } from 'react-icons/lu'

import type { UndoReport } from '../../operations/adminOperationsApi'

const T = 'admin:assistant.proposal.plan.undo'

/**
 * « Annuler » under an applied plan: undoes the journal lines of its applied steps that can
 * still be undone, then says how many were (« 2 sur 3 annulées »).
 */
export function PlanUndo({
  journalIds,
  onUndo,
}: {
  journalIds: readonly string[]
  onUndo: (journalIds: readonly string[]) => Promise<UndoReport | null>
}) {
  const { t } = useTranslation()
  const [state, setState] = useState<
    | { kind: 'idle' }
    | { kind: 'pending' }
    | { kind: 'done'; report: UndoReport | null }
  >({ kind: 'idle' })

  if (state.kind === 'done')
    return (
      <Text fontSize="xs" color="fg.muted" aria-live="polite">
        {state.report
          ? t(`${T}.done`, {
              count: state.report.undone,
              undone: state.report.undone,
              total: state.report.total,
            })
          : t(`${T}.failed`)}
      </Text>
    )

  return (
    <HStack gap="2">
      <Button
        size="xs"
        variant="outline"
        loading={state.kind === 'pending'}
        onClick={async () => {
          setState({ kind: 'pending' })
          try {
            setState({ kind: 'done', report: await onUndo(journalIds) })
          } catch {
            setState({ kind: 'done', report: null })
          }
        }}
      >
        <LuUndo2 aria-hidden />
        {t(`${T}.button`, { count: journalIds.length })}
      </Button>
    </HStack>
  )
}
