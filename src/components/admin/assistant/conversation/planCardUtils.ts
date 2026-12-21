import type { PlanReport, PlanStep, StepReport } from './plan'

/**
 * Pure rules of the plan card: which steps can be ticked, what unticking or ticking one does to
 * the steps it depends on or that depend on it, and how steps are grouped.
 */

export interface PlanStepView {
  readonly step: PlanStep
  readonly report: StepReport | null
  /** Applied by an earlier click: shown done, never sent again. */
  readonly done: boolean
  /** Blocked, or depends on a blocked step: the server would skip it. */
  readonly unavailable: boolean
}

export interface PlanGroup {
  readonly id: string
  readonly steps: readonly PlanStepView[]
}

const reportLines = (report: PlanReport | null) =>
  new Map((report?.steps ?? []).map((line) => [line.id, line]))

export function planStepViews(
  steps: readonly PlanStep[],
  report: PlanReport | null
): PlanStepView[] {
  const lines = reportLines(report)
  const unavailable = new Set<string>()
  // Steps only depend on earlier steps: one pass in order settles every chain.
  for (const step of steps)
    if (
      step.blocking.length > 0 ||
      step.dependsOn.some((parent) => unavailable.has(parent))
    )
      unavailable.add(step.id)
  return steps.map((step) => {
    const line = lines.get(step.id) ?? null
    return {
      step,
      report: line,
      done: line?.status === 'applied',
      unavailable: unavailable.has(step.id),
    }
  })
}

export const isSelectable = (view: PlanStepView): boolean =>
  !view.done && !view.unavailable

/**
 * The steps ticked when the card opens: every step that can be applied, except those the server
 * asks never to preselect (a free-text message); after an application, those not applied yet,
 * except the ones the admin had left unticked.
 */
export function initialSelection(views: readonly PlanStepView[]): Set<string> {
  return new Set(
    views
      .filter(
        (view) =>
          isSelectable(view) &&
          view.report?.reason !== 'not_selected' &&
          !(view.report === null && view.step.preselect === false)
      )
      .map((view) => view.step.id)
  )
}

/** The applied steps whose journal line can still be undone, in the plan's order. */
export const undoableSteps = (views: readonly PlanStepView[]): string[] =>
  views.flatMap((view) =>
    view.done && view.report?.undoable && view.report.journalId
      ? [view.report.journalId]
      : []
  )

function closure(
  start: string,
  next: (id: string) => readonly string[]
): Set<string> {
  const found = new Set<string>()
  const queue = [start]
  while (queue.length > 0) {
    const id = queue.shift() as string
    for (const other of next(id))
      if (!found.has(other)) {
        found.add(other)
        queue.push(other)
      }
  }
  return found
}

/**
 * Ticks or unticks a step. Unticking also unticks every step that depends on it, directly or
 * not; ticking also ticks the steps it depends on that are not applied yet.
 */
export function toggleStep(
  views: readonly PlanStepView[],
  selection: ReadonlySet<string>,
  id: string,
  checked: boolean
): Set<string> {
  const byId = new Map(views.map((view) => [view.step.id, view]))
  const target = byId.get(id)
  const result = new Set(selection)
  if (!target || !isSelectable(target)) return result
  if (!checked) {
    result.delete(id)
    const dependents = closure(id, (parent) =>
      views
        .filter((view) => view.step.dependsOn.includes(parent))
        .map((view) => view.step.id)
    )
    for (const dependent of dependents) result.delete(dependent)
    return result
  }
  result.add(id)
  const ancestors = closure(
    id,
    (child) => byId.get(child)?.step.dependsOn ?? []
  )
  for (const ancestor of ancestors) {
    const view = byId.get(ancestor)
    if (view && isSelectable(view)) result.add(ancestor)
  }
  return result
}

/** The ids to send, in the plan's order, only steps that can still be applied. */
export const selectedStepIds = (
  views: readonly PlanStepView[],
  selection: ReadonlySet<string>
): string[] =>
  views
    .filter((view) => isSelectable(view) && selection.has(view.step.id))
    .map((view) => view.step.id)

/** One block per created record, in the order of the plan. */
export function groupSteps(views: readonly PlanStepView[]): PlanGroup[] {
  const groups = new Map<string, PlanStepView[]>()
  for (const view of views) {
    const list = groups.get(view.step.group)
    if (list) list.push(view)
    else groups.set(view.step.group, [view])
  }
  return [...groups].map(([id, steps]) => ({ id, steps }))
}

/** The titles of the steps a step depends on, for « après « … » ». */
export const parentTitles = (
  steps: readonly PlanStep[],
  step: PlanStep
): string[] =>
  step.dependsOn.flatMap((parent) => {
    const found = steps.find((candidate) => candidate.id === parent)
    return found ? [found.title] : []
  })
