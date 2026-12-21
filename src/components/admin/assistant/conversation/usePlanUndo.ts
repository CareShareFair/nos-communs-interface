import { getApolloContext } from '@apollo/client/react'
import { useCallback, useContext } from 'react'

import type { UndoReport } from '../../operations/adminOperationsApi'
import { useOperationUndo } from '../../operations/useOperationUndo'

/**
 * « Annuler » of a plan card: undoes journal lines one by one (with the toast of the undo), then
 * refreshes the admin lists on screen.
 */
export function usePlanUndo() {
  const client = useContext(getApolloContext()).client
  const refresh = useCallback(
    () => void client?.refetchQueries({ include: 'active' }),
    [client]
  )
  const { undo } = useOperationUndo(refresh)
  return useCallback(
    async (journalIds: readonly string[]): Promise<UndoReport | null> =>
      (await undo({ batchIds: [], journalIds })).report,
    [undo]
  )
}
