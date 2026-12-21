import { useCallback, useEffect, useRef, useState } from 'react'

import { useAdminOperationsAuth } from '../operations/useAdminOperationsAuth'
import { fetchToday, type TodayBoard } from './todayApi'

export interface TodayState {
  readonly board: TodayBoard | null
  readonly loading: boolean
  readonly failed: boolean
}

/** The signals of « Aujourd'hui », read when the page opens and on `reload()`. */
export function useToday({ fetchImpl }: { fetchImpl?: typeof fetch } = {}) {
  const authOf = useAdminOperationsAuth()
  const authRef = useRef(authOf)
  authRef.current = authOf
  const [state, setState] = useState<TodayState>({
    board: null,
    loading: true,
    failed: false,
  })
  const [generation, setGeneration] = useState(0)

  useEffect(() => {
    let current = true
    setState((previous) => ({ ...previous, loading: true, failed: false }))
    fetchToday(authRef.current(), fetchImpl).then(
      (board) => current && setState({ board, loading: false, failed: false }),
      () =>
        current &&
        setState((previous) => ({ ...previous, loading: false, failed: true }))
    )
    return () => {
      current = false
    }
  }, [generation, fetchImpl])

  const reload = useCallback(() => setGeneration((value) => value + 1), [])
  return { ...state, reload }
}
