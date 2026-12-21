import { describe, expect, it, vi } from 'vitest'

import { AdminOperationsError } from '../adminOperationsApi'
import { applyRequest, stageRequest } from '../operationBatch'
import {
  type OperationRequest,
  recordKeyOf,
  targetPlan,
  undoTargetOf,
} from '../operationPlans'
import { runUndo } from '../operationUndo'

const auth = { apiUrl: 'https://api.test', token: 'jwt', language: 'fr' }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

type Step = { id: string; op: string; input: Record<string, unknown> }
const bodyOf = (init?: RequestInit) =>
  JSON.parse(String(init?.body)) as {
    steps: Step[]
    selectedStepIds?: string[]
    fingerprints?: Record<string, string>
  }

const targets = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `/users/u-${i + 1}`,
    label: `User ${i + 1}`,
  }))

const disable = (count: number): OperationRequest => ({
  op: 'user.disable',
  targets: targets(count),
})

/** A server that stages every step, blocking the users named in `blocked`. */
const stagingServer = (blocked: string[] = []) =>
  vi.fn<typeof fetch>(async (_url, init) =>
    json({
      steps: bodyOf(init).steps.map((step) => ({
        id: step.id,
        op: step.op,
        title: `Désactiver ${String(step.input.user)}`,
        summary: 'actif → désactivé',
        blocking: blocked.includes(String(step.input.user))
          ? ['Administrateur : refusé.']
          : [],
      })),
    })
  )

describe('targetPlan', () => {
  it('builds one step per target, named by the last segment of its IRI', () => {
    const plan = targetPlan({
      op: 'booking.message_parties',
      targets: [{ id: '/material_bookings/b%201', label: 'Tente' }],
      extra: { message: 'Bonjour' },
    })
    expect(plan.steps).toEqual([
      {
        id: 't1',
        op: 'booking.message_parties',
        input: { message: 'Bonjour', booking: 'b 1' },
      },
    ])
    expect(plan.byStep.get('t1')?.label).toBe('Tente')
    expect(recordKeyOf('plain-uuid')).toBe('plain-uuid')
  })
})

describe('stageRequest', () => {
  it('stages a long selection as plans of at most 50 steps and flags the blocked rows', async () => {
    const fetchImpl = stagingServer(['u-2', 'u-120'])

    const staged = await stageRequest(disable(120), auth, fetchImpl)

    expect(fetchImpl).toHaveBeenCalledTimes(3)
    expect(
      fetchImpl.mock.calls.map(([, init]) => bodyOf(init).steps.length)
    ).toEqual([50, 50, 20])
    expect(staged.rows).toHaveLength(120)
    expect(
      staged.rows.filter((row) => row.blocked).map((row) => row.target.label)
    ).toEqual(['User 2', 'User 120'])
    expect(staged.rows[1]!.reasons).toEqual(['Administrateur : refusé.'])
    expect(staged.rows[0]!.step?.summary).toBe('actif → désactivé')
  })

  it('marks a row the server did not stage as blocked', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json({ steps: [] }))
    const staged = await stageRequest(disable(1), auth, fetchImpl)
    expect(staged.rows[0]).toMatchObject({ blocked: true, step: null })
  })
})

describe('applyRequest', () => {
  it('applies only the rows nothing blocks and reports every row', async () => {
    const plan = targetPlan(disable(3))
    const fetchImpl = vi.fn<typeof fetch>(async (_url, init) => {
      const { steps, selectedStepIds = [] } = bodyOf(init)
      return json({
        batchId: 'batch-1',
        status: 'partial',
        steps: steps.map((step) =>
          !selectedStepIds.includes(step.id)
            ? {
                id: step.id,
                op: step.op,
                status: 'skipped',
                reason: 'not_selected',
              }
            : step.id === 't3'
              ? {
                  id: step.id,
                  op: step.op,
                  status: 'skipped',
                  reason: 'now_blocked',
                  message: 'Devenu administrateur.',
                }
              : {
                  id: step.id,
                  op: step.op,
                  status: 'applied',
                  journalId: `j-${step.id}`,
                  undoable: true,
                }
        ),
      })
    })

    const applied = await applyRequest(
      plan,
      {
        stepIds: ['t1', 't3'],
        fingerprints: { t1: 'f-1', t2: 'f-2', t3: 'f-3' },
      },
      auth,
      fetchImpl
    )

    expect(bodyOf(fetchImpl.mock.calls[0]![1]).selectedStepIds).toEqual([
      't1',
      't3',
    ])
    // The fingerprints the admin saw, for the selected steps only.
    expect(bodyOf(fetchImpl.mock.calls[0]![1]).fingerprints).toEqual({
      t1: 'f-1',
      t3: 'f-3',
    })
    expect(applied.batchIds).toEqual(['batch-1'])
    expect(
      applied.outcomes.map(({ target, status, reason, message, undoable }) => ({
        label: target.label,
        status,
        reason,
        message,
        undoable,
      }))
    ).toEqual([
      {
        label: 'User 1',
        status: 'applied',
        reason: null,
        message: null,
        undoable: true,
      },
      {
        label: 'User 2',
        status: 'skipped',
        reason: 'not_selected',
        message: null,
        undoable: false,
      },
      {
        label: 'User 3',
        status: 'skipped',
        reason: 'now_blocked',
        message: 'Devenu administrateur.',
        undoable: false,
      },
    ])
    expect(undoTargetOf(applied.batchIds, applied.outcomes)).toEqual({
      batchIds: ['batch-1'],
      journalIds: [],
    })
  })

  it('carries on after a plan whose request fails, and skips a plan with nothing selected', async () => {
    const plan = targetPlan(disable(120))
    let call = 0
    const fetchImpl = vi.fn<typeof fetch>(async (_url, init) => {
      call++
      if (call === 1)
        return json(
          {
            code: 'too_many_requests',
            message: 'Too many requests, try again later.',
            retryAfter: 120,
          },
          429
        )
      const { selectedStepIds = [] } = bodyOf(init)
      return json({
        status: 'applied',
        steps: selectedStepIds.map((id) => ({
          id,
          op: 'user.disable',
          status: 'applied',
          journalId: `j-${id}`,
          undoable: true,
        })),
      })
    })
    // Nothing selected in the second plan (t51–t100).
    const selected = [...plan.steps.slice(0, 50), ...plan.steps.slice(100)].map(
      (step) => step.id
    )

    const applied = await applyRequest(
      plan,
      { stepIds: selected },
      auth,
      fetchImpl
    )

    expect(fetchImpl).toHaveBeenCalledTimes(2)
    const byStatus = (status: string) =>
      applied.outcomes.filter((outcome) => outcome.status === status).length
    expect(byStatus('failed')).toBe(50)
    // The server's English words are not shown: the reason is.
    expect(applied.outcomes[0]).toMatchObject({
      message: null,
      reason: 'too_many_requests',
    })
    expect(byStatus('skipped')).toBe(50)
    expect(byStatus('applied')).toBe(20)
    // No batch named: the lines are undone one by one.
    expect(
      undoTargetOf(applied.batchIds, applied.outcomes)?.journalIds
    ).toHaveLength(20)
  })

  it('offers no undo when nothing applied can be undone', () => {
    expect(
      undoTargetOf(
        ['b'],
        [
          {
            target: { id: 'x', label: 'X' },
            stepId: 't1',
            status: 'applied',
            reason: null,
            message: null,
            journalId: 'j-1',
            undoable: false,
          },
        ]
      )
    ).toBeNull()
  })
})

describe('runUndo', () => {
  it('undoes each batch, merges the reports and counts the failures', async () => {
    const fetchImpl = vi.fn<typeof fetch>(async (url) =>
      String(url).includes('b-2')
        ? json({ code: 'undo_of_undo', message: 'An undo is not undone.' }, 409)
        : json({
            lines: [
              { journalId: '1', status: 'undone' },
              { journalId: '2', status: 'skipped', reason: 'already_undone' },
            ],
          })
    )

    const outcome = await runUndo(
      { batchIds: ['b-1', 'b-2', 'b-3'], journalIds: [] },
      auth,
      fetchImpl
    )

    expect(fetchImpl).toHaveBeenCalledTimes(3)
    expect(outcome.report).toMatchObject({ undone: 2, total: 4 })
    expect(outcome.failures).toBe(1)
    expect(outcome.error).toBeInstanceOf(AdminOperationsError)
    expect((outcome.error as AdminOperationsError).undoOfUndo).toBe(true)
  })
})
