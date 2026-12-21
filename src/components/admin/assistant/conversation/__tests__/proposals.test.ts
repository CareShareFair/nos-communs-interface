import { describe, expect, it, vi } from 'vitest'

import {
  type AssistantMessage,
  type ConversationAction,
  conversationReducer,
  type ConversationState,
  EMPTY_CONVERSATION,
  readThreadMessages,
} from '../conversationReducer'
import { type Proposal, proposalResultHref, readProposal } from '../proposals'
import { type ApplyOutcome, applyProposal, patchOfApply } from '../proposalsApi'
import { parseTurnEvent } from '../turnEvents'
import { runApply, runDiscard } from '../useAssistantProposals'
import { PARTIAL_REPORT, RAW_PLAN } from './planFixtures'

const rawProposal = {
  id: 'p-1',
  kind: 'create_material',
  title: 'Vidéoprojecteur Epson',
  summary: 'Géré par Gétigné Collectif, gratuit dans le réseau Vega.',
  fields: [
    { label: 'Marque', value: 'Epson' },
    { label: 'Prix', value: 0 },
    { label: '', value: 'dropped' },
  ],
  warnings: ['Aucune photo'],
  blocking: [],
  status: 'draft',
}

const event = (raw: object): ConversationAction => {
  const parsed = parseTurnEvent(JSON.stringify(raw))
  if (!parsed) throw new Error(`not an event: ${JSON.stringify(raw)}`)
  return { type: 'event', event: parsed }
}

const run = (...actions: ConversationAction[]) =>
  actions.reduce(conversationReducer, EMPTY_CONVERSATION)

const proposalsOf = (state: ConversationState) =>
  (state.messages[state.messages.length - 1] as AssistantMessage).proposals

describe('proposal events', () => {
  it('reads a proposal event and drops a malformed one', () => {
    const parsed = parseTurnEvent(
      JSON.stringify({ type: 'proposal', proposal: rawProposal })
    )
    expect(parsed).toMatchObject({
      type: 'proposal',
      proposal: {
        id: 'p-1',
        kind: 'create_material',
        fields: [
          { label: 'Marque', value: 'Epson' },
          { label: 'Prix', value: '0' },
        ],
        warnings: ['Aucune photo'],
        status: 'draft',
        pending: null,
      },
    })
    expect(
      parseTurnEvent(
        JSON.stringify({
          type: 'proposal',
          proposal: { ...rawProposal, kind: 'delete_user' },
        })
      )
    ).toBeNull()
    expect(
      parseTurnEvent(JSON.stringify({ type: 'proposal', proposal: {} }))
    ).toBeNull()
  })

  it('offers a streamed proposal as a draft whatever it claims', () => {
    const parsed = parseTurnEvent(
      JSON.stringify({
        type: 'proposal',
        proposal: { ...rawProposal, status: 'applied' },
      })
    )
    expect(parsed).toMatchObject({ proposal: { status: 'draft' } })
  })

  it('adds proposals to the streaming answer, then patches one by id', () => {
    let state = run(
      { type: 'send', id: 'm1', text: 'Crée un vidéoprojecteur' },
      event({ type: 'proposal', proposal: rawProposal }),
      event({
        type: 'proposal',
        proposal: { ...rawProposal, id: 'p-2', kind: 'create_booking' },
      }),
      event({ type: 'proposal', proposal: { ...rawProposal, title: 'Epson' } }),
      event({ type: 'turn.done', outcome: 'answer' })
    )
    expect(proposalsOf(state).map(({ id, title }) => [id, title])).toEqual([
      ['p-1', 'Epson'],
      ['p-2', 'Vidéoprojecteur Epson'],
    ])
    state = conversationReducer(state, {
      type: 'proposal',
      proposalId: 'p-2',
      patch: { pending: 'apply' },
    })
    expect(proposalsOf(state).map(({ pending }) => pending)).toEqual([
      null,
      'apply',
    ])
  })

  it('reloads a thread with each proposal at its final status', () => {
    const [, answer] = readThreadMessages({
      messages: [
        { role: 'user', text: 'Réserve le Traffic' },
        {
          role: 'assistant',
          text: 'Voici la proposition.',
          proposals: [
            {
              ...rawProposal,
              status: 'applied',
              result: { entity: 'material', id: 42, label: 'Epson EB' },
            },
            { ...rawProposal, id: 'p-2', status: 'stale', message: 'Changé' },
            { ...rawProposal, id: 'p-3', status: 'bogus' },
          ],
        },
      ],
    }) as [unknown, AssistantMessage]
    expect(answer.proposals.map((p) => [p.status, p.result, p.notice])).toEqual(
      [
        ['applied', { entity: 'material', id: '42', label: 'Epson EB' }, null],
        ['stale', null, { kind: 'server', text: 'Changé' }],
        ['draft', null, null],
      ]
    )
  })

  it('reads a plan with its steps, and its report from a saved thread', () => {
    const parsed = parseTurnEvent(
      JSON.stringify({ type: 'proposal', proposal: RAW_PLAN })
    )
    expect(parsed).toMatchObject({
      proposal: { kind: 'plan', status: 'draft', report: null },
    })
    if (parsed?.type !== 'proposal') throw new Error('not a proposal')
    expect(parsed.proposal.steps.map((step) => step.id)).toEqual([
      's1',
      's2',
      's3',
      's4',
      's5',
    ])
    const [answer] = readThreadMessages({
      messages: [
        {
          role: 'assistant',
          text: '',
          proposals: [
            { ...RAW_PLAN, status: 'partial', result: PARTIAL_REPORT },
          ],
        },
      ],
    }) as [AssistantMessage]
    expect(answer.proposals[0]).toMatchObject({
      status: 'partial',
      result: null,
      report: PARTIAL_REPORT,
    })
  })

  it('links the created row in its admin list', () => {
    expect(
      proposalResultHref({ entity: 'material', id: 'm-7', label: null })
    ).toBe('/admin/materials?peek=m-7')
    expect(
      proposalResultHref({ entity: 'booking', id: 'b-9', label: null })
    ).toBe('/admin/bookings?peek=b-9')
  })
})

const json = (status: number, body: unknown) =>
  new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

describe('applyProposal', () => {
  const auth = { apiUrl: 'https://api.test', token: 'jwt', language: 'fr' }

  it('posts the ticked steps with the token and reads the report', async () => {
    const fetchImpl = vi.fn(async () => json(200, PARTIAL_REPORT))
    await expect(
      applyProposal(
        'p 1',
        auth,
        ['s1', 's2'],
        fetchImpl as unknown as typeof fetch
      )
    ).resolves.toEqual({ kind: 'applied', report: PARTIAL_REPORT })
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('https://api.test/admin/assistant/proposals/p%201/apply')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ steps: ['s1', 's2'] })
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer jwt'
    )
  })

  it('sends no body without steps, and reads every answer', async () => {
    const fetchImpl = vi.fn(async () => json(200, PARTIAL_REPORT))
    await applyProposal('p', auth, null, fetchImpl as unknown as typeof fetch)
    expect(
      (fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body
    ).toBeUndefined()

    const answer = (status: number, body: unknown) =>
      applyProposal('p', auth, ['s1'], (async () =>
        json(status, body)) as unknown as typeof fetch)
    const stale = { ...PARTIAL_REPORT, status: 'stale', applied: 0 }
    await expect(
      answer(409, { code: 'stale', message: 'Changé', ...stale })
    ).resolves.toEqual({
      kind: 'conflict',
      code: 'stale',
      message: 'Changé',
      report: stale,
    })
    await expect(answer(409, { code: 'in_progress' })).resolves.toEqual({
      kind: 'conflict',
      code: 'in_progress',
      message: null,
      report: null,
    })
    const failed = { ...PARTIAL_REPORT, status: 'failed', applied: 0 }
    await expect(
      answer(422, { code: 'refused', message: 'Plus de stock', ...failed })
    ).resolves.toEqual({
      kind: 'refused',
      message: 'Plus de stock',
      report: failed,
    })
    await expect(answer(403, null)).resolves.toEqual({ kind: 'forbidden' })
    await expect(answer(400, { code: 'bad_request' })).resolves.toEqual({
      kind: 'error',
      message: null,
    })
  })

  it('maps each outcome to the card status', () => {
    const patch = (outcome: ApplyOutcome) => patchOfApply(outcome).status
    const applied = { ...PARTIAL_REPORT, status: 'applied' as const }
    expect(patch({ kind: 'applied', report: applied })).toBe('applied')
    expect(patch({ kind: 'applied', report: PARTIAL_REPORT })).toBe('partial')
    expect(
      patch({
        kind: 'conflict',
        code: 'already_applied',
        message: null,
        report: null,
      })
    ).toBe('applied')
    expect(
      patch({
        kind: 'conflict',
        code: 'discarded',
        message: null,
        report: null,
      })
    ).toBe('discarded')
    expect(
      patch({ kind: 'conflict', code: 'stale', message: null, report: null })
    ).toBe('stale')
    expect(
      patch({
        kind: 'conflict',
        code: 'in_progress',
        message: null,
        report: null,
      })
    ).toBeUndefined()
    expect(
      patch({
        kind: 'refused',
        message: 'Non',
        report: { ...PARTIAL_REPORT, status: 'failed' },
      })
    ).toBe('failed')
    expect(patch({ kind: 'refused', message: 'Non', report: null })).toBe(
      'refused'
    )
    expect(patch({ kind: 'forbidden' })).toBeUndefined()
    expect(patchOfApply({ kind: 'error', message: null }).notice).toEqual({
      kind: 'error',
    })
  })
})

/** A store backed by the real reducer, as the hook's is. */
const storeWith = (proposal: Proposal) => {
  let state = run(
    { type: 'send', id: 'm1', text: 'x' },
    event({ type: 'proposal', proposal: RAW_PLAN }),
    event({ type: 'turn.done', outcome: 'answer' })
  )
  state = conversationReducer(state, {
    type: 'proposal',
    proposalId: proposal.id,
    patch: proposal,
  })
  return {
    find: (id: string) => proposalsOf(state).find((p) => p.id === id) ?? null,
    patch: (proposalId: string, patch: Partial<Proposal>) => {
      state = conversationReducer(state, {
        type: 'proposal',
        proposalId,
        patch,
      })
    },
  }
}

const plan = readProposal(RAW_PLAN) as Proposal
describe('runApply', () => {
  it('sends one request for two clicks, then refreshes once', async () => {
    const store = storeWith(plan)
    let resolve!: (outcome: ApplyOutcome) => void
    const apply = vi.fn(
      () => new Promise<ApplyOutcome>((done) => (resolve = done))
    )
    const onApplied = vi.fn()
    const first = runApply('p-1', ['s1'], { ...store, apply, onApplied })
    expect(store.find('p-1')?.pending).toBe('apply')
    const second = runApply('p-1', ['s1'], { ...store, apply, onApplied })
    resolve({ kind: 'applied', report: PARTIAL_REPORT })
    await Promise.all([first, second])
    expect(apply).toHaveBeenCalledTimes(1)
    expect(apply).toHaveBeenCalledWith('p-1', ['s1'])
    expect(onApplied).toHaveBeenCalledWith(PARTIAL_REPORT)
    expect(store.find('p-1')).toMatchObject({
      status: 'partial',
      report: PARTIAL_REPORT,
      pending: null,
    })
  })

  it('retries a partial plan, merging the reports, and stops once applied', async () => {
    const store = storeWith({
      ...plan,
      status: 'partial',
      report: PARTIAL_REPORT,
    })
    const apply = vi.fn(async (): Promise<ApplyOutcome> => ({
      kind: 'applied',
      report: {
        status: 'applied',
        applied: 2,
        steps: [
          { ...PARTIAL_REPORT.steps[0], reason: 'earlier' },
          {
            ...PARTIAL_REPORT.steps[1],
            status: 'applied',
            reason: null,
            message: null,
          },
        ],
      },
    }))
    await runApply('p-1', ['s2'], { ...store, apply, onApplied: vi.fn() })
    const after = store.find('p-1')
    expect(after?.status).toBe('applied')
    expect(after?.report?.steps.map((s) => [s.id, s.status])).toEqual([
      ['s1', 'applied'],
      ['s2', 'applied'],
      ['s3', 'skipped'],
      ['s4', 'skipped'],
      ['s5', 'skipped'],
    ])
    await runApply('p-1', ['s3'], { ...store, apply, onApplied: vi.fn() })
    expect(apply).toHaveBeenCalledTimes(1)
  })

  it('sends nothing without a ticked step, nor for a former kind', async () => {
    const apply = vi.fn()
    await runApply('p-1', [], { ...storeWith(plan), apply, onApplied: vi.fn() })
    const legacy = storeWith(plan)
    legacy.patch('p-1', { status: 'draft' })
    await runApply('p-1', ['s1'], {
      find: (id) => {
        const found = legacy.find(id)
        return found ? { ...found, kind: 'create_material' } : null
      },
      patch: legacy.patch,
      apply,
      onApplied: vi.fn(),
    })
    expect(apply).not.toHaveBeenCalled()
  })

  it('keeps the draft with a message when the request did not go out', async () => {
    const store = storeWith(plan)
    await runApply('p-1', ['s1'], {
      ...store,
      apply: () => Promise.reject(new TypeError('offline')),
      onApplied: vi.fn(),
    })
    expect(store.find('p-1')).toMatchObject({
      status: 'draft',
      pending: null,
      notice: { kind: 'network' },
    })
  })

  it('discards a draft once', async () => {
    const store = storeWith(plan)
    const discard = vi.fn(async () => undefined)
    await Promise.all([
      runDiscard('p-1', { ...store, discard }),
      runDiscard('p-1', { ...store, discard }),
    ])
    expect(discard).toHaveBeenCalledTimes(1)
    expect(store.find('p-1')?.status).toBe('discarded')
  })
})
