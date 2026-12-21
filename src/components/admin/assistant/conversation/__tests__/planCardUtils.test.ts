import { describe, expect, it } from 'vitest'

import {
  mergeReports,
  type PlanReport,
  readPlanReport,
  readPlanSteps,
  refetchAfterReport,
  stepResultHref,
} from '../plan'
import {
  groupSteps,
  initialSelection,
  parentTitles,
  planStepViews,
  selectedStepIds,
  toggleStep,
  undoableSteps,
} from '../planCardUtils'
import { PARTIAL_REPORT, PLAN_STEPS, RAW_PLAN } from './planFixtures'

const views = planStepViews(PLAN_STEPS, null)
const ids = (set: ReadonlySet<string>) => [...set].sort()

describe('plan steps', () => {
  it('reads the staged steps, dropping a step without id or a duplicate', () => {
    const steps = readPlanSteps([
      ...RAW_PLAN.steps,
      { title: 'x' },
      { id: 's1' },
    ])
    expect(steps.map((s) => s.id)).toEqual(['s1', 's2', 's3', 's4', 's5'])
    expect(steps[2]).toMatchObject({ dependsOn: ['s1'], group: 's1' })
    expect(steps[3].blocking).toEqual([
      'Marion est déjà emprunteuse ce jour-là',
    ])
  })

  it('makes a blocked step and its dependents unavailable', () => {
    expect(views.map((v) => [v.step.id, v.unavailable])).toEqual([
      ['s1', false],
      ['s2', false],
      ['s3', false],
      ['s4', true],
      ['s5', true],
    ])
  })

  it('ticks every applicable step when the card opens', () => {
    expect(ids(initialSelection(views))).toEqual(['s1', 's2', 's3'])
  })

  it('after a partial application, ticks what is left but what the admin left unticked', () => {
    const after = planStepViews(PLAN_STEPS, PARTIAL_REPORT)
    expect(after[0].done).toBe(true)
    expect(ids(initialSelection(after))).toEqual(['s2'])
  })

  it('unticking a step unticks its dependents, ticking one ticks its parents', () => {
    const all = initialSelection(views)
    expect(ids(toggleStep(views, all, 's1', false))).toEqual([])
    expect(ids(toggleStep(views, all, 's2', false))).toEqual(['s1', 's3'])
    expect(ids(toggleStep(views, new Set(), 's3', true))).toEqual(['s1', 's3'])
  })

  it('never ticks a blocked step nor an applied parent', () => {
    expect(ids(toggleStep(views, new Set(), 's5', true))).toEqual([])
    const after = planStepViews(PLAN_STEPS, PARTIAL_REPORT)
    expect(ids(toggleStep(after, new Set(), 's3', true))).toEqual(['s3'])
  })

  it('sends the ticked applicable steps in plan order', () => {
    expect(selectedStepIds(views, new Set(['s3', 's1', 's4']))).toEqual([
      's1',
      's3',
    ])
  })

  it('groups the steps by created record and names the parents', () => {
    expect(
      groupSteps(views).map((g) => [g.id, g.steps.map((v) => v.step.id)])
    ).toEqual([
      ['s1', ['s1', 's3']],
      ['s2', ['s2']],
      ['s4', ['s4', 's5']],
    ])
    expect(parentTitles(PLAN_STEPS, PLAN_STEPS[2])).toEqual([
      'Créer « Résidence Hugo »',
    ])
  })
})

describe('plan reports', () => {
  it('reads a report and drops unknown lines', () => {
    const report = readPlanReport({
      code: 'refused',
      status: 'failed',
      applied: 0,
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'failed',
          reason: 'refused',
          message: 'Non',
          result: null,
        },
        { id: 's2', status: 'exploded' },
      ],
    })
    expect(report).toEqual({
      status: 'failed',
      applied: 0,
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'failed',
          reason: 'refused',
          message: 'Non',
          result: null,
        },
      ],
    })
    expect(readPlanReport({ code: 'in_progress' })).toBeNull()
  })

  it('merges a new report over the previous one, never undoing an applied step', () => {
    const next: PlanReport = {
      status: 'applied',
      applied: 2,
      steps: [
        { ...PARTIAL_REPORT.steps[0], reason: 'earlier', result: null },
        {
          id: 's2',
          op: 'material.create',
          status: 'applied',
          reason: null,
          message: null,
          result: { entity: 'material', id: 'm-1', label: 'Tente' },
        },
      ],
    }
    const merged = mergeReports(PARTIAL_REPORT, next)
    expect(merged.status).toBe('applied')
    expect(merged.applied).toBe(2)
    expect(
      merged.steps.map((s) => [s.id, s.status, s.result?.id ?? null])
    ).toEqual([
      ['s1', 'applied', 'c-1'],
      ['s2', 'applied', 'm-1'],
      ['s3', 'skipped', null],
      ['s4', 'skipped', null],
      ['s5', 'skipped', null],
    ])
    const downgraded = mergeReports(PARTIAL_REPORT, {
      status: 'failed',
      applied: 0,
      steps: [
        { ...PARTIAL_REPORT.steps[0], status: 'stale', reason: 'changed' },
      ],
    })
    expect(downgraded.steps[0].status).toBe('applied')
  })

  it('links a created record in its admin list, not a membership', () => {
    expect(
      stepResultHref({ entity: 'community', id: 'c-1', label: null })
    ).toBe('/admin/communities?peek=c-1')
    expect(
      stepResultHref({ entity: 'membership', id: 'x', label: null })
    ).toBeNull()
  })

  it('refreshes the lists of what was just created', () => {
    expect(refetchAfterReport(PARTIAL_REPORT)).toEqual([
      'AdminCommunitiesList',
      'AdminListGroupedRows',
      'AdminListCounts',
      'AdminListFacets',
    ])
    expect(
      refetchAfterReport({
        ...PARTIAL_REPORT,
        steps: [{ ...PARTIAL_REPORT.steps[0], reason: 'earlier' }],
      })
    ).toEqual([])
  })
})

describe('preselect and undo (lot 5)', () => {
  const message = PLAN_STEPS.map((step) =>
    step.id === 's3' ? { ...step, preselect: false as const } : step
  )

  it('reads `preselect: false` and leaves such a step unticked until the admin ticks it', () => {
    const [read] = readPlanSteps([
      { id: 'm1', op: 'booking.message_parties', preselect: false },
    ])
    expect(read!.preselect).toBe(false)
    const [defaulted] = readPlanSteps([{ id: 'm2', preselect: true }])
    expect(defaulted).not.toHaveProperty('preselect')

    const fresh = planStepViews(message, null)
    expect(ids(initialSelection(fresh))).toEqual(['s1', 's2'])
    expect(ids(toggleStep(fresh, initialSelection(fresh), 's3', true))).toEqual(
      ['s1', 's2', 's3']
    )
  })

  it('keeps a step that failed ticked after an application, even unpreselected', () => {
    const report: PlanReport = {
      status: 'partial',
      applied: 1,
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'applied',
          reason: null,
          message: null,
          result: null,
        },
        {
          id: 's3',
          op: 'member.add',
          status: 'failed',
          reason: 'error',
          message: null,
          result: null,
        },
      ],
    }
    expect(ids(initialSelection(planStepViews(message, report)))).toEqual([
      's2',
      's3',
    ])
  })

  it('reads the journal line of each applied step and lists those still undoable', () => {
    const report = readPlanReport({
      status: 'partial',
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'applied',
          journalId: 10,
          undoable: true,
        },
        { id: 's2', op: 'material.create', status: 'applied', journalId: 11 },
        { id: 's3', op: 'member.add', status: 'applied', undoable: true },
        {
          id: 's4',
          op: 'booking.create',
          status: 'failed',
          journalId: 12,
          undoable: true,
        },
      ],
    })
    expect(report!.steps[1]).toMatchObject({ journalId: '11' })
    expect(report!.steps[1]).not.toHaveProperty('undoable')
    expect(undoableSteps(planStepViews(PLAN_STEPS, report))).toEqual(['10'])
  })

  it('keeps the journal line of a step applied earlier when the new report has no record', () => {
    const first = readPlanReport({
      status: 'partial',
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'applied',
          journalId: 10,
          undoable: true,
          result: { entity: 'community', id: 'c-1' },
        },
      ],
    })!
    const second = readPlanReport({
      status: 'applied',
      steps: [
        {
          id: 's1',
          op: 'community.create',
          status: 'applied',
          reason: 'earlier',
        },
      ],
    })!
    expect(mergeReports(first, second).steps[0]).toMatchObject({
      journalId: '10',
      undoable: true,
      reason: 'earlier',
    })
  })
})
