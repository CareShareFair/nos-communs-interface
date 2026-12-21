import type { PlanStep, StepReport } from '../assistant/conversation/plan'
import {
  AdminOperationsError,
  applyOperations,
  type OperationsAuth,
  type OperationSelection,
  stageOperations,
} from './adminOperationsApi'
import {
  chunk,
  type OperationRequest,
  type RowOutcome,
  rowOutcomes,
  type StagedRow,
  stagedRows,
  type TargetPlan,
  targetPlan,
} from './operationPlans'

/**
 * The two calls of an action on rows: stage (what would happen to each row, nothing written),
 * then apply the rows nothing blocks. A selection longer than a plan is sent as several plans,
 * one after the other.
 */

export interface StagedRequest {
  readonly plan: TargetPlan
  readonly rows: readonly StagedRow[]
}

export async function stageRequest(
  request: OperationRequest,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<StagedRequest> {
  const plan = targetPlan(request)
  const steps: PlanStep[] = []
  for (const part of chunk(plan.steps)) {
    const staged = await stageOperations({ steps: part }, auth, fetchImpl)
    steps.push(...staged.steps)
  }
  return { plan, rows: stagedRows(steps, plan.byStep) }
}

export interface AppliedRequest {
  readonly outcomes: readonly RowOutcome[]
  /** One per plan sent; null when the server named none. */
  readonly batchIds: readonly (string | null)[]
}

/** The reason of rows whose request failed: the server's words are not shown (English). */
const failureReason = (error: unknown): string =>
  error instanceof AdminOperationsError
    ? error.tooManyRequests
      ? 'too_many_requests'
      : error.forbidden
        ? 'forbidden'
        : 'error'
    : 'error'

const failedLine = (id: string, op: string, reason: string): StepReport => ({
  id,
  op,
  status: 'failed',
  reason,
  message: null,
  result: null,
})

/**
 * Applies the selected steps, each with the fingerprint of its staged display. A plan whose
 * request fails marks its rows failed with the error and the next plans are still sent; a row
 * left out (blocked at staging) is reported `skipped`.
 */
export async function applyRequest(
  plan: TargetPlan,
  selection: OperationSelection,
  auth: OperationsAuth,
  fetchImpl: typeof fetch = fetch
): Promise<AppliedRequest> {
  const selected = new Set(selection.stepIds)
  const lines: StepReport[] = []
  const batchIds: (string | null)[] = []
  for (const part of chunk(plan.steps)) {
    const ids = part.filter((step) => selected.has(step.id)).map((s) => s.id)
    if (ids.length === 0) continue
    try {
      const applied = await applyOperations(
        { steps: part },
        auth,
        { stepIds: ids, fingerprints: selection.fingerprints },
        fetchImpl
      )
      batchIds.push(applied.batchId)
      lines.push(...applied.report.steps)
    } catch (error) {
      const reason = failureReason(error)
      for (const id of ids) lines.push(failedLine(id, part[0]!.op, reason))
    }
  }
  const reported = new Set(lines.map((line) => line.id))
  for (const step of plan.steps)
    if (!selected.has(step.id) && !reported.has(step.id))
      lines.push({
        id: step.id,
        op: step.op,
        status: 'skipped',
        reason: 'blocked',
        message: null,
        result: null,
      })
  const report = { status: 'applied' as const, applied: 0, steps: lines }
  return { outcomes: rowOutcomes(report, plan.byStep), batchIds }
}
