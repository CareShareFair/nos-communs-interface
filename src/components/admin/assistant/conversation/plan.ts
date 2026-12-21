import type { ListEntity } from '../../list/core/listSpec'
import { ENTITY_LIST_PATHS, refHref } from './answerSegments'
import {
  type LabelledValue,
  objectOf,
  readFields,
  stringsOf,
  textOf,
} from './readValues'

/**
 * A plan proposed by the assistant: steps staged by the server (`src/Admin/Operation/README.md`
 * in the back), applied in part or whole by the admin, and the report of each application.
 */

export interface PlanStep {
  readonly id: string
  readonly op: string
  readonly dependsOn: readonly string[]
  /** The step that creates the record this step completes (its own id when it creates one). */
  readonly group: string
  readonly title: string
  readonly summary: string | null
  readonly fields: readonly LabelledValue[]
  readonly warnings: readonly string[]
  readonly blocking: readonly string[]
  /**
   * False for a step that must never start ticked (a free-text message): the admin ticks it
   * knowingly. Absent means true.
   */
  readonly preselect?: false
  /**
   * The fingerprint of the facts the dry run relied on, sent back on apply: a step whose
   * record changed since the admin saw it is reported stale instead of applied.
   */
  readonly fingerprint?: string
}

export const PLAN_STATUSES = ['applied', 'partial', 'stale', 'failed'] as const
export type PlanStatus = (typeof PLAN_STATUSES)[number]

/**
 * `partial`: applied in Communo, but Keycloak could not be updated (the account's status, say):
 * applying the step again finishes it.
 */
export const STEP_STATUSES = [
  'applied',
  'partial',
  'skipped',
  'stale',
  'failed',
] as const
export type StepStatus = (typeof STEP_STATUSES)[number]

export interface StepResult {
  readonly entity: string
  readonly id: string
  readonly label: string | null
}

export interface StepReport {
  readonly id: string
  readonly op: string
  readonly status: StepStatus
  readonly reason: string | null
  readonly message: string | null
  readonly result: StepResult | null
  /** The journal line written for the step, when it was applied (lot 5). */
  readonly journalId?: string
  /** Whether that line can still be undone. Absent means false. */
  readonly undoable?: true
}

export interface PlanReport {
  readonly status: PlanStatus
  readonly applied: number
  readonly steps: readonly StepReport[]
}

export function readPlanSteps(raw: unknown): PlanStep[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  return raw.flatMap((item) => {
    const step = objectOf(item)
    const id = textOf(step?.id)
    if (!step || !id || seen.has(id)) return []
    seen.add(id)
    const fingerprint = textOf(step.fingerprint)
    return [
      {
        id,
        op: textOf(step.op) ?? '',
        dependsOn: stringsOf(step.dependsOn),
        group: textOf(step.group) ?? id,
        title: textOf(step.title) ?? id,
        summary: textOf(step.summary),
        fields: readFields(step.fields),
        warnings: stringsOf(step.warnings),
        blocking: stringsOf(step.blocking),
        ...(step.preselect === false ? { preselect: false as const } : {}),
        ...(fingerprint ? { fingerprint } : {}),
      },
    ]
  })
}

function readStepResult(raw: unknown): StepResult | null {
  const result = objectOf(raw)
  const entity = textOf(result?.entity)
  const id = textOf(result?.id)
  return entity && id ? { entity, id, label: textOf(result?.label) } : null
}

/** `journalId` and `undoable` of an applied step, only when the server sent them. */
function journalOf(
  step: Record<string, unknown>
): Pick<StepReport, 'journalId' | 'undoable'> {
  const journalId = textOf(step.journalId)
  if (!journalId) return {}
  return step.undoable === true ? { journalId, undoable: true } : { journalId }
}

/** A report `{status, applied, steps}`, or null when the body carries none. */
export function readPlanReport(raw: unknown): PlanReport | null {
  const report = objectOf(raw)
  const status = PLAN_STATUSES.find((value) => value === report?.status)
  if (!report || !status || !Array.isArray(report.steps)) return null
  const steps = report.steps.flatMap((item): StepReport[] => {
    const step = objectOf(item)
    const id = textOf(step?.id)
    const stepStatus = STEP_STATUSES.find((value) => value === step?.status)
    if (!step || !id || !stepStatus) return []
    return [
      {
        id,
        op: textOf(step.op) ?? '',
        status: stepStatus,
        reason: textOf(step.reason),
        message: textOf(step.message),
        result: readStepResult(step.result),
        ...journalOf(step),
      },
    ]
  })
  const applied =
    typeof report.applied === 'number' && Number.isFinite(report.applied)
      ? report.applied
      : steps.filter((step) => step.status === 'applied').length
  return { status, applied, steps }
}

/**
 * The report of a new application over the previous one: the new line of a step wins, except
 * that a step applied before stays applied (with its record); a step the new report leaves out
 * keeps its previous line.
 */
export function mergeReports(
  previous: PlanReport | null,
  next: PlanReport
): PlanReport {
  if (!previous) return next
  const before = new Map(previous.steps.map((step) => [step.id, step]))
  const steps = next.steps.map((step) => {
    const earlier = before.get(step.id)
    before.delete(step.id)
    if (earlier?.status === 'applied' && step.status !== 'applied')
      return earlier
    if (earlier?.status === 'applied' && !step.result)
      return {
        ...journalOf({ ...earlier }),
        ...step,
        result: earlier.result,
      }
    return step
  })
  const merged = [...steps, ...before.values()]
  return {
    status: next.status,
    applied: merged.filter((step) => step.status === 'applied').length,
    steps: merged,
  }
}

const isListEntity = (entity: string): entity is ListEntity =>
  Object.prototype.hasOwnProperty.call(ENTITY_LIST_PATHS, entity)

/** The admin list previewing the created record, or null for a record with no list (a membership). */
export const stepResultHref = (result: StepResult): string | null =>
  isListEntity(result.entity) ? refHref(result.entity, result.id) : null

/** The admin list queries refreshed once records of these entities were created. */
const REFETCH_BY_ENTITY: Record<string, readonly string[]> = {
  material: ['AdminMaterialsList', 'AdminMaterialsOfGroupedPage'],
  booking: ['AdminBookingsList'],
  community: ['AdminCommunitiesList'],
  membership: ['AdminCommunitiesList', 'AdminUsersList'],
  user: ['AdminUsersList'],
  network: ['AdminNetworksList'],
}

export function refetchAfterReport(report: PlanReport): string[] {
  const names = new Set<string>()
  for (const step of report.steps) {
    if (step.status !== 'applied' || step.reason === 'earlier') continue
    for (const name of REFETCH_BY_ENTITY[step.result?.entity ?? ''] ?? [])
      names.add(name)
  }
  if (names.size === 0) return []
  return [
    ...names,
    'AdminListGroupedRows',
    'AdminListCounts',
    'AdminListFacets',
  ]
}
