import { describe, expect, it, vi } from 'vitest'

import {
  AdminOperationsError,
  applyOperations,
  fetchBookingHistory,
  fetchJournal,
  journalSearch,
  readUndoReport,
  stageOperations,
  undoJournalBatch,
  undoJournalLine,
} from '../adminOperationsApi'

const auth = { apiUrl: 'https://api.test', token: 'jwt', language: 'fr-FR' }

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

const fetchOf = (response: Response) =>
  vi.fn<typeof fetch>(async () => response)

const callOf = (fetchImpl: ReturnType<typeof fetchOf>) => {
  const [url, init] = fetchImpl.mock.calls[0]!
  return {
    url: String(url),
    method: init?.method,
    headers: init?.headers as Record<string, string>,
    body: init?.body ? JSON.parse(String(init.body)) : undefined,
  }
}

const plan = {
  title: 'Désactiver 2 comptes',
  steps: [
    { id: 't1', op: 'user.disable', input: { user: 'u-1' } },
    { id: 't2', op: 'user.disable', input: { user: 'u-2' } },
  ],
}

describe('stageOperations', () => {
  it('posts the plan and reads the staged steps, preselect and blocking included', async () => {
    const fetchImpl = fetchOf(
      json({
        title: 'Désactiver 2 comptes',
        steps: [
          {
            id: 't1',
            op: 'user.disable',
            title: 'Désactiver Alice',
            summary: 'Statut : actif → désactivé',
            fields: [{ label: 'Statut', value: 'actif → désactivé' }],
            warnings: [],
            blocking: [],
          },
          {
            id: 't2',
            op: 'user.disable',
            title: 'Désactiver Ada',
            blocking: ['Ada est administratrice.'],
            preselect: false,
          },
        ],
      })
    )

    const staged = await stageOperations(plan, auth, fetchImpl)

    const call = callOf(fetchImpl)
    expect(call.url).toBe('https://api.test/admin/operations/stage')
    expect(call.method).toBe('POST')
    expect(call.headers).toMatchObject({
      Authorization: 'Bearer jwt',
      'accept-language': 'fr-FR',
      'Content-Type': 'application/json',
    })
    expect(call.body).toEqual(plan)
    expect(staged.title).toBe('Désactiver 2 comptes')
    expect(staged.steps.map((step) => step.blocking)).toEqual([
      [],
      ['Ada est administratrice.'],
    ])
    expect(staged.steps[0]!.preselect).toBeUndefined()
    expect(staged.steps[1]!.preselect).toBe(false)
  })

  it('throws the server message on a refused plan', async () => {
    const fetchImpl = fetchOf(json({ message: 'Plan invalide.' }, 400))
    await expect(stageOperations(plan, auth, fetchImpl)).rejects.toMatchObject({
      status: 400,
      serverMessage: 'Plan invalide.',
    })
  })
})

describe('applyOperations', () => {
  const report = {
    batchId: 'b-1',
    status: 'partial',
    applied: 1,
    steps: [
      {
        id: 't1',
        op: 'user.disable',
        status: 'applied',
        journalId: 41,
        undoable: true,
        result: { entity: 'user', id: 'u-1', label: 'Alice' },
      },
      {
        id: 't2',
        op: 'user.disable',
        status: 'skipped',
        reason: 'not_selected',
      },
    ],
  }

  it('sends the selected steps and reads the batch, journal ids and undoable flags', async () => {
    const fetchImpl = fetchOf(json(report))

    const applied = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchImpl
    )

    expect(callOf(fetchImpl).url).toBe(
      'https://api.test/admin/operations/apply'
    )
    expect(callOf(fetchImpl).body).toEqual({ ...plan, selectedStepIds: ['t1'] })
    expect(applied.batchId).toBe('b-1')
    expect(applied.report.status).toBe('partial')
    expect(applied.report.steps[0]).toMatchObject({
      status: 'applied',
      journalId: '41',
      undoable: true,
    })
    expect(applied.report.steps[1]).not.toHaveProperty('journalId')
    expect(applied.report.steps[1]).not.toHaveProperty('undoable')
  })

  it('reads the unresolved steps of the answer', async () => {
    const applied = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchOf(
        json({
          ...report,
          errors: [
            {
              id: 't2',
              op: 'user.disable',
              error: { code: 'not_found', message: 'Aucun compte « u-2 ».' },
            },
          ],
        })
      )
    )
    expect(applied.errors).toEqual([
      { id: 't2', op: 'user.disable', message: 'Aucun compte « u-2 ».' },
    ])
  })

  it('sends the fingerprints of the selected steps only, none when there are none', async () => {
    const fetchImpl = fetchOf(json(report))
    await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'], fingerprints: { t1: 'f-1', t2: 'f-2' } },
      fetchImpl
    )
    expect(callOf(fetchImpl).body).toEqual({
      ...plan,
      selectedStepIds: ['t1'],
      fingerprints: { t1: 'f-1' },
    })

    const withoutAny = fetchOf(json(report))
    await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'], fingerprints: { t2: 'f-2' } },
      withoutAny
    )
    expect(callOf(withoutAny).body).not.toHaveProperty('fingerprints')
  })

  it('reads a partial step: applied in Communo, Keycloak to retry', async () => {
    const applied = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchOf(
        json({
          status: 'partial',
          steps: [{ id: 't1', op: 'user.disable', status: 'partial' }],
        })
      )
    )
    expect(applied.report.steps[0]).toMatchObject({ status: 'partial' })
  })

  it('always sends selectedStepIds, even empty', async () => {
    const fetchImpl = fetchOf(json(report))
    await applyOperations(plan, auth, { stepIds: [] }, fetchImpl)
    expect(callOf(fetchImpl).body).toEqual({ ...plan, selectedStepIds: [] })
  })

  it('throws an invalid plan with its code', async () => {
    const error = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchOf(
        json(
          {
            code: 'invalid_plan',
            message: 'The plan is not valid.',
            violations: [{ path: 'steps[0].op', code: 'not_offered' }],
          },
          422
        )
      )
    ).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(AdminOperationsError)
    expect(error).toMatchObject({ status: 422, code: 'invalid_plan' })
  })

  it('refuses a forbidden answer even with a report', async () => {
    const error = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchOf(json(report, 403))
    ).catch((caught: unknown) => caught)
    expect(error).toBeInstanceOf(AdminOperationsError)
    expect((error as AdminOperationsError).forbidden).toBe(true)
  })

  it('reads a 429 with its delay, from the body or the Retry-After header', async () => {
    const fromBody = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchOf(
        json(
          {
            code: 'too_many_requests',
            message: 'Too many requests, try again later.',
            retryAfter: 90,
          },
          429
        )
      )
    ).catch((caught: unknown) => caught)
    expect(fromBody).toMatchObject({
      tooManyRequests: true,
      retryAfter: 90,
    })

    const fromHeader = await applyOperations(
      plan,
      auth,
      { stepIds: ['t1'] },
      fetchOf(
        new Response(JSON.stringify({ code: 'too_many_requests' }), {
          status: 429,
          headers: { 'Retry-After': '30' },
        })
      )
    ).catch((caught: unknown) => caught)
    expect(fromHeader).toMatchObject({ tooManyRequests: true, retryAfter: 30 })
  })
})

describe('undo', () => {
  const target = { type: 'user', id: 'u-1', label: 'Alice' }

  it('posts to the line and batch endpoints and reads their report', async () => {
    const line = fetchOf(
      json({
        status: 'undone',
        undone: 1,
        total: 1,
        batchId: 'undo-1',
        lines: [
          {
            journalId: '41',
            action: 'user.disable',
            target,
            status: 'undone',
            reason: null,
            message: null,
            undoJournalId: '50',
          },
        ],
      })
    )
    const lineReport = await undoJournalLine('41', auth, line)
    expect(callOf(line).url).toBe('https://api.test/admin/journal/41/undo')
    expect(callOf(line).method).toBe('POST')
    expect(lineReport).toEqual({
      status: 'undone',
      undone: 1,
      total: 1,
      batchId: 'undo-1',
      lines: [
        {
          journalId: '41',
          action: 'user.disable',
          target,
          status: 'undone',
          reason: null,
          message: null,
          undoJournalId: '50',
        },
      ],
    })

    const batch = fetchOf(
      json({
        status: 'partial',
        undone: 1,
        total: 4,
        batchId: 'undo-2',
        lines: [
          { journalId: '41', status: 'undone', undoJournalId: '51' },
          {
            journalId: '42',
            status: 'skipped',
            reason: 'expired',
            message: 'Délai dépassé.',
          },
          { journalId: '43', status: 'stale', reason: 'changed' },
          { journalId: '44', status: 'failed', reason: 'refused' },
          { journalId: '45', status: 'weird' },
          { status: 'undone' },
        ],
      })
    )
    const batchReport = await undoJournalBatch('b 1', auth, batch)
    expect(callOf(batch).url).toBe(
      'https://api.test/admin/journal/batches/b%201/undo'
    )
    expect(batchReport).toMatchObject({
      status: 'partial',
      undone: 1,
      total: 4,
    })
    expect(batchReport.lines.map((l) => l.status)).toEqual([
      'undone',
      'skipped',
      'stale',
      'failed',
      // An unknown status is never claimed undone.
      'failed',
    ])
  })

  it('reads a report where nothing could be undone', () => {
    expect(
      readUndoReport({
        status: 'nothing',
        undone: 0,
        total: 1,
        batchId: null,
        lines: [
          { journalId: '41', status: 'skipped', reason: 'already_undone' },
        ],
      })
    ).toMatchObject({ status: 'nothing', batchId: null, undone: 0 })
    expect(readUndoReport({ undone: 2 })).toBeNull()
  })

  it('keeps a partial line and the superseded and changed skip reasons', () => {
    const report = readUndoReport({
      status: 'partial',
      undone: 0,
      total: 3,
      batchId: 'b-2',
      lines: [
        { journalId: '41', status: 'partial' },
        { journalId: '42', status: 'skipped', reason: 'superseded' },
        { journalId: '43', status: 'skipped', reason: 'changed' },
      ],
    })
    expect(
      report?.lines.map(({ status, reason }) => ({ status, reason }))
    ).toEqual([
      { status: 'partial', reason: null },
      { status: 'skipped', reason: 'superseded' },
      { status: 'skipped', reason: 'changed' },
    ])
  })

  it('throws 409 undo_of_undo and 404 with their code', async () => {
    const undoOfUndo = await undoJournalLine(
      '41',
      auth,
      fetchOf(
        json({ code: 'undo_of_undo', message: 'An undo is not undone.' }, 409)
      )
    ).catch((caught: unknown) => caught)
    expect(undoOfUndo).toBeInstanceOf(AdminOperationsError)
    expect((undoOfUndo as AdminOperationsError).undoOfUndo).toBe(true)

    const missing = await undoJournalBatch(
      'b-9',
      auth,
      fetchOf(json({ code: 'not_found', message: 'No such batch.' }, 404))
    ).catch((caught: unknown) => caught)
    expect((missing as AdminOperationsError).notFound).toBe(true)
  })
})

describe('journal', () => {
  it('writes only the filters given in the query string', () => {
    expect(journalSearch({})).toBe('')
    expect(
      journalSearch({
        action: 'user.disable',
        origin: ' ',
        from: '2026-12-01',
        cursor: 'abc',
      })
    ).toBe('?action=user.disable&from=2026-12-01&cursor=abc')
  })

  it('reads a page, dropping malformed lines', async () => {
    const fetchImpl = fetchOf(
      json({
        items: [
          {
            id: 7,
            occurredAt: '2026-12-05T10:00:00+01:00',
            action: 'user.disable',
            origin: 'assistant',
            originRef: 'p-1',
            status: 'applied',
            actor: { id: 'a-1', name: 'Leny' },
            target: { type: 'user', id: 'u-1', label: 'Alice' },
            before: { enabled: true },
            after: { enabled: false },
            batchId: 'b-1',
            undoable: true,
            undoableUntil: '2026-12-12T10:00:00+01:00',
          },
          { id: 8 },
          'garbage',
        ],
        nextCursor: 'next',
      })
    )

    const page = await fetchJournal({ origin: 'assistant' }, auth, fetchImpl)

    expect(callOf(fetchImpl).url).toBe(
      'https://api.test/admin/journal?origin=assistant'
    )
    expect(callOf(fetchImpl).method).toBe('GET')
    expect(page.nextCursor).toBe('next')
    expect(page.items).toHaveLength(1)
    expect(page.items[0]).toMatchObject({
      id: '7',
      origin: 'assistant',
      actor: { id: 'a-1', name: 'Leny' },
      target: { type: 'user', id: 'u-1', label: 'Alice' },
      before: { enabled: true },
      undoable: true,
      undoOfId: null,
    })
  })
})

describe('fetchBookingHistory', () => {
  it('reads the booking and its created, change and admin items', async () => {
    const fetchImpl = fetchOf(
      json({
        booking: { id: 'b-uuid', label: 'Tente — Alice', status: 'confirmed' },
        items: [
          {
            kind: 'created',
            id: 'b-uuid',
            occurredAt: '2026-11-30T09:00:00.000+00:00',
            actor: { id: 'u-1', name: 'Alice' },
          },
          {
            kind: 'change',
            id: 'a-1',
            occurredAt: '2026-12-01T09:00:00.000+00:00',
            actor: null,
            field: 'status',
            from: 'pending',
            to: 'confirmed',
          },
          {
            kind: 'admin',
            id: 'j-9',
            occurredAt: '2026-12-02T09:00:00.000+00:00',
            action: 'booking.remind_owner',
            origin: 'manual',
            status: 'applied',
            actor: { id: null, name: null },
            target: { type: 'booking', id: 'b-uuid', label: null },
            undoable: false,
          },
          { kind: 'change', id: 'a-2', occurredAt: '2026-12-03T09:00:00Z' },
          { kind: 'mystery', id: 'x', occurredAt: '2026-12-03T09:00:00Z' },
        ],
      })
    )

    const history = await fetchBookingHistory('b-uuid', auth, fetchImpl)

    expect(callOf(fetchImpl).url).toBe(
      'https://api.test/admin/bookings/b-uuid/history'
    )
    expect(history.booking).toEqual({
      id: 'b-uuid',
      label: 'Tente — Alice',
      status: 'confirmed',
    })
    expect(history.items.map((item) => item.kind)).toEqual([
      'created',
      'change',
      'admin',
    ])
    expect(history.items[0]).toEqual({
      kind: 'created',
      id: 'b-uuid',
      occurredAt: '2026-11-30T09:00:00.000+00:00',
      actor: { id: 'u-1', name: 'Alice' },
    })
    expect(history.items[1]).toEqual({
      kind: 'change',
      id: 'a-1',
      occurredAt: '2026-12-01T09:00:00.000+00:00',
      actor: null,
      field: 'status',
      from: 'pending',
      to: 'confirmed',
    })
    expect(history.items[2]).toMatchObject({
      kind: 'admin',
      id: 'j-9',
      entry: {
        action: 'booking.remind_owner',
        origin: 'manual',
        // A rule or a deleted account: no actor.
        actor: null,
      },
    })
  })

  it('throws 404 for an unknown booking', async () => {
    await expect(
      fetchBookingHistory(
        'nope',
        auth,
        fetchOf(json({ code: 'not_found', message: 'No such booking.' }, 404))
      )
    ).rejects.toMatchObject({ status: 404, code: 'not_found' })
  })
})
