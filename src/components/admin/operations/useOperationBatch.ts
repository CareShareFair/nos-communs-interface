import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import {
  type AppliedRequest,
  applyRequest,
  type StagedRequest,
  stageRequest,
} from './operationBatch'
import {
  applicableStepIds,
  type OperationRequest,
  type RowOutcome,
  stagedFingerprints,
  type StagedRow,
} from './operationPlans'
import { operationsErrorText } from './operationsErrors'
import { useAdminOperationsAuth } from './useAdminOperationsAuth'

export type BatchPhase =
  'idle' | 'staging' | 'review' | 'applying' | 'done' | 'error'

export interface BatchState {
  readonly phase: BatchPhase
  readonly rows: readonly StagedRow[]
  readonly outcomes: readonly RowOutcome[]
  /** The sentence of a known failure (429…); null for the dialog's generic one. */
  readonly error: string | null
}

const IDLE: BatchState = { phase: 'idle', rows: [], outcomes: [], error: null }

/**
 * The life of one action on rows: a request staged as soon as it is set (`staging` then
 * `review`), applied on confirmation (`applying` then `done`). Setting another request, or
 * none, forgets the previous one; an answer for a forgotten request is dropped.
 */
export function useOperationBatch(
  request: OperationRequest | null,
  onApplied: (applied: AppliedRequest) => void,
  { fetchImpl }: { fetchImpl?: typeof fetch } = {}
) {
  const { t } = useTranslation()
  const tRef = useRef(t)
  tRef.current = t
  const authOf = useAdminOperationsAuth()
  const [state, setState] = useState<BatchState>(IDLE)
  const staged = useRef<StagedRequest | null>(null)
  const current = useRef<OperationRequest | null>(request)
  // The auth of the moment the request was set: a token refresh must not stage it again.
  const authRef = useRef(authOf)
  authRef.current = authOf

  useEffect(() => {
    current.current = request
    staged.current = null
    if (!request) {
      setState(IDLE)
      return
    }
    setState({ ...IDLE, phase: 'staging' })
    stageRequest(request, authRef.current(), fetchImpl).then(
      (result) => {
        if (current.current !== request) return
        staged.current = result
        setState({ ...IDLE, phase: 'review', rows: result.rows })
      },
      (error: unknown) => {
        if (current.current !== request) return
        setState({
          ...IDLE,
          phase: 'error',
          error: operationsErrorText(error, tRef.current),
        })
      }
    )
  }, [request, fetchImpl])

  const apply = useCallback(async () => {
    const result = staged.current
    const forRequest = current.current
    if (!result || state.phase !== 'review') return
    const selected = applicableStepIds(result.rows)
    if (selected.length === 0) return
    setState((previous) => ({ ...previous, phase: 'applying' }))
    try {
      const applied = await applyRequest(
        result.plan,
        { stepIds: selected, fingerprints: stagedFingerprints(result.rows) },
        authRef.current(),
        fetchImpl
      )
      if (current.current !== forRequest) return
      setState((previous) => ({
        ...previous,
        phase: 'done',
        outcomes: applied.outcomes,
      }))
      onApplied(applied)
    } catch (error) {
      if (current.current !== forRequest) return
      setState((previous) => ({
        ...previous,
        phase: 'error',
        error: operationsErrorText(error, tRef.current),
      }))
    }
  }, [state.phase, onApplied, fetchImpl])

  return { ...state, apply }
}

export type OperationBatch = ReturnType<typeof useOperationBatch>
