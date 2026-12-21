import type {
  PlanReport,
  PlanStep,
  StepStatus,
} from '../assistant/conversation/plan'
import type { OperationStepInput, UndoReport } from './adminOperationsApi'

/**
 * Pure rules of the support actions: one step per target, plans cut to the server's size, and
 * the report of each step read back as the outcome of its row.
 */

/** The server's `Plan::MAX_STEPS`: a longer selection is sent as several plans. */
export const MAX_PLAN_STEPS = 50

/** The support operations of the admin lists (`OperationRegistry` on the back). */
export const SUPPORT_OPERATIONS = [
  'user.disable',
  'user.enable',
  'material.pause',
  'material.publish',
  'booking.remind_owner',
  'booking.remind_return',
  'booking.message_parties',
  'community.message_admins',
] as const
export type SupportOperation = (typeof SUPPORT_OPERATIONS)[number]

/** A row an action targets: its id in the list and the name the dialog shows. */
export interface OperationTarget {
  readonly id: string
  readonly label: string
}

/** A request for an action on some rows, what opens the confirmation. */
export interface OperationRequest {
  readonly op: SupportOperation
  readonly targets: readonly OperationTarget[]
  /** Input every step carries besides its target (the message of a `…message_…`
   * operation). */
  readonly extra?: Readonly<Record<string, unknown>>
}

/**
 * What the server resolves a record by: the last segment of its IRI (`/users/<uuid>` → the
 * uuid, `/materials/<slug>` → the slug), or the id itself.
 */
export function recordKeyOf(id: string): string {
  const last = id.split('/').filter(Boolean).pop() ?? id
  try {
    return decodeURIComponent(last)
  } catch {
    return last
  }
}

/** The input key naming the target: `user.disable` → `user`. */
export const targetKeyOf = (op: string): string => op.split('.')[0] ?? op

export interface TargetPlan {
  readonly steps: readonly OperationStepInput[]
  /** The row of each step, by step id. */
  readonly byStep: ReadonlyMap<string, OperationTarget>
}

/** One step per target, ids `t1`, `t2`… in the selection's order. */
export function targetPlan(request: OperationRequest): TargetPlan {
  const key = targetKeyOf(request.op)
  const byStep = new Map<string, OperationTarget>()
  const steps = request.targets.map((target, index): OperationStepInput => {
    const id = `t${index + 1}`
    byStep.set(id, target)
    return {
      id,
      op: request.op,
      input: { ...request.extra, [key]: recordKeyOf(target.id) },
    }
  })
  return { steps, byStep }
}

export function chunk<T>(items: readonly T[], size = MAX_PLAN_STEPS): T[][] {
  const chunks: T[][] = []
  for (let index = 0; index < items.length; index += size)
    chunks.push(items.slice(index, index + size))
  return chunks
}

/** A row as staging found it: what applying would do, or why it would be refused. */
export interface StagedRow {
  readonly target: OperationTarget
  readonly stepId: string
  readonly step: PlanStep | null
  readonly blocked: boolean
  readonly reasons: readonly string[]
}

export function stagedRows(
  steps: readonly PlanStep[],
  byStep: ReadonlyMap<string, OperationTarget>
): StagedRow[] {
  const staged = new Map(steps.map((step) => [step.id, step]))
  return [...byStep].map(([stepId, target]) => {
    const step = staged.get(stepId) ?? null
    const reasons = step?.blocking ?? []
    return {
      target,
      stepId,
      step,
      blocked: !step || reasons.length > 0,
      reasons,
    }
  })
}

export const applicableStepIds = (rows: readonly StagedRow[]): string[] =>
  rows.filter((row) => !row.blocked).map((row) => row.stepId)

/** `{stepId: fingerprint}` of the staged rows, as the admin saw them. */
export const stagedFingerprints = (
  rows: readonly StagedRow[]
): Record<string, string> =>
  Object.fromEntries(
    rows.flatMap((row) =>
      row.step?.fingerprint ? [[row.stepId, row.step.fingerprint]] : []
    )
  )

/** What applying did with a row. `missing`: the report says nothing of its step. */
export interface RowOutcome {
  readonly target: OperationTarget
  readonly stepId: string
  readonly status: StepStatus | 'missing'
  readonly reason: string | null
  readonly message: string | null
  readonly journalId: string | null
  readonly undoable: boolean
}

export function rowOutcomes(
  report: PlanReport,
  byStep: ReadonlyMap<string, OperationTarget>
): RowOutcome[] {
  const lines = new Map(report.steps.map((line) => [line.id, line]))
  return [...byStep].map(([stepId, target]) => {
    const line = lines.get(stepId)
    return {
      target,
      stepId,
      status: line?.status ?? 'missing',
      reason: line?.reason ?? null,
      message: line?.message ?? null,
      journalId: line?.journalId ?? null,
      undoable: line?.undoable === true && !!line.journalId,
    }
  })
}

export const appliedRows = (outcomes: readonly RowOutcome[]) =>
  outcomes.filter((outcome) => outcome.status === 'applied')

/** What to undo after an application: its batches, or its lines when no batch was named. */
export interface UndoTarget {
  readonly batchIds: readonly string[]
  readonly journalIds: readonly string[]
}

export function undoTargetOf(
  batchIds: readonly (string | null)[],
  outcomes: readonly RowOutcome[]
): UndoTarget | null {
  const undoable = outcomes.filter((outcome) => outcome.undoable)
  if (undoable.length === 0) return null
  const batches = batchIds.filter((id): id is string => !!id)
  return {
    batchIds: batches,
    journalIds: batches.length > 0 ? [] : undoable.map((o) => o.journalId!),
  }
}

/** Several undo reports (one per batch or line) as one. */
export function mergeUndoReports(reports: readonly UndoReport[]): UndoReport {
  const undone = reports.reduce((sum, report) => sum + report.undone, 0)
  const total = reports.reduce((sum, report) => sum + report.total, 0)
  return {
    status: undone === 0 ? 'nothing' : undone === total ? 'undone' : 'partial',
    undone,
    total,
    // Several undos have several batches: none names them all.
    batchId: reports.length === 1 ? (reports[0]?.batchId ?? null) : null,
    lines: reports.flatMap((report) => report.lines),
  }
}
