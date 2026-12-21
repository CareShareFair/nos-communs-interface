import { describe, expect, it } from 'vitest'

import { emptyListSpec } from '../../../list/core/listSpec'
import {
  type AssistantMessage,
  type ConversationAction,
  conversationReducer,
  EMPTY_CONVERSATION,
  readThreadMessages,
} from '../conversationReducer'
import { parseTurnEvent, type TurnEvent } from '../turnEvents'

const event = (raw: object): ConversationAction => {
  const parsed = parseTurnEvent(JSON.stringify(raw))
  if (!parsed) throw new Error(`not an event: ${JSON.stringify(raw)}`)
  return { type: 'event', event: parsed }
}

const run = (...actions: ConversationAction[]) =>
  actions.reduce(conversationReducer, EMPTY_CONVERSATION)

const answerOf = (state: ReturnType<typeof run>) =>
  state.messages[state.messages.length - 1] as AssistantMessage

const userSpec = emptyListSpec('user')

describe('parseTurnEvent', () => {
  it('drops what is not a known, well-formed event', () => {
    expect(parseTurnEvent('not json')).toBeNull()
    expect(parseTurnEvent('[]')).toBeNull()
    expect(parseTurnEvent('{"type":"mystery"}')).toBeNull()
    expect(parseTurnEvent('{"type":"turn.start"}')).toBeNull()
    expect(parseTurnEvent('{"type":"step","status":"done"}')).toBeNull()
    expect(
      parseTurnEvent('{"type":"view","entity":"user","spec":{"nope":1}}')
    ).toBeNull()
    expect(
      parseTurnEvent(
        JSON.stringify({ type: 'view', entity: 'booking', spec: userSpec })
      )
    ).toBeNull()
  })

  it('keeps only refs with a handle, a known entity, an id and a label', () => {
    const parsed = parseTurnEvent(
      JSON.stringify({
        type: 'refs',
        refs: {
          U1: { label: 'Élodie', entity: 'user', id: 'u-1' },
          C2: { label: 'Les Amis', entity: 'circle', id: 7 },
          X: { label: 'Bad', entity: 'planet', id: 'x' },
          '<b>': { label: 'Bad', entity: 'user', id: 'x' },
          N: { entity: 'user', id: 'x' },
        },
      })
    ) as Extract<TurnEvent, { type: 'refs' }>
    expect(parsed.refs).toEqual({
      U1: { label: 'Élodie', entity: 'user', id: 'u-1' },
      C2: { label: 'Les Amis', entity: 'community', id: '7' },
    })
  })
})

describe('conversationReducer', () => {
  it('streams a whole turn into one answer', () => {
    const state = run(
      { type: 'send', id: 'm1', text: 'Qui n’a jamais réservé ?' },
      event({ type: 'turn.start', threadId: 't1', turnId: 'r1' }),
      event({
        type: 'step',
        id: 's1',
        kind: 'tool',
        tool: 'list',
        status: 'running',
        label: 'Je lis 25 utilisateurs…',
        facts: { count: 25 },
      }),
      event({ type: 'text.delta', text: 'Trois personnes : ' }),
      event({
        type: 'step',
        id: 's1',
        kind: 'tool',
        status: 'done',
        label: 'Je lis 25 utilisateurs…',
      }),
      event({ type: 'step', id: 's2', kind: 'think', status: 'running' }),
      event({ type: 'text.delta', text: '[[U1]].' }),
      event({
        type: 'refs',
        refs: { U1: { label: 'Élodie', entity: 'user', id: 'u-1' } },
      }),
      event({
        type: 'view',
        entity: 'user',
        spec: userSpec,
        title: 'Jamais réservé',
        count: 3,
      }),
      event({
        type: 'turn.done',
        outcome: 'view',
        usage: {},
        budget: { used: 2, limit: 10, resetsAt: '2026-11-28T00:00:00Z' },
      })
    )
    expect(state.threadId).toBe('t1')
    expect(state.running).toBe(false)
    expect(state.budget).toEqual({
      used: 2,
      limit: 10,
      resetsAt: '2026-11-28T00:00:00Z',
    })
    expect(state.messages[0]).toEqual({
      role: 'user',
      id: 'm1',
      text: 'Qui n’a jamais réservé ?',
    })
    const answer = answerOf(state)
    expect(answer).toMatchObject({
      status: 'done',
      outcome: 'view',
      text: 'Trois personnes : [[U1]].',
      refs: { U1: { label: 'Élodie', entity: 'user', id: 'u-1' } },
      view: { entity: 'user', title: 'Jamais réservé', count: 3 },
      viewState: { kind: 'offered' },
    })
    // One step per id, updated in place; the one left running is settled at the end.
    expect(
      answer.steps.map(({ id, status, count }) => ({ id, status, count }))
    ).toEqual([
      { id: 's1', status: 'done', count: null },
      { id: 's2', status: 'done', count: null },
    ])
  })

  it('marks the running state while streaming', () => {
    const state = run({ type: 'send', id: 'm1', text: 'x' })
    expect(state.running).toBe(true)
    expect(answerOf(state).status).toBe('streaming')
  })

  it('keeps a provider error until the turn is done', () => {
    const state = run(
      { type: 'send', id: 'm1', text: 'x' },
      event({ type: 'error', code: 'overloaded', retryable: true }),
      event({ type: 'turn.done', outcome: 'error' })
    )
    expect(answerOf(state)).toMatchObject({
      outcome: 'error',
      error: { kind: 'provider', code: 'overloaded', retryable: true },
    })
  })

  it('reads a refusal, a stop and a cut stream', () => {
    expect(
      answerOf(
        run(
          { type: 'send', id: 'm1', text: 'x' },
          { type: 'failed', error: { kind: 'turn_running' } }
        )
      )
    ).toMatchObject({
      status: 'done',
      outcome: 'error',
      error: { kind: 'turn_running' },
    })

    const stopped = run(
      { type: 'send', id: 'm1', text: 'x' },
      event({ type: 'text.delta', text: 'Début' }),
      { type: 'stopped' },
      // Late events of an aborted stream change nothing.
      event({ type: 'text.delta', text: ' suite' })
    )
    expect(stopped.running).toBe(false)
    expect(answerOf(stopped)).toMatchObject({
      text: 'Début',
      outcome: 'interrupted',
    })

    const cut = run({ type: 'send', id: 'm1', text: 'x' }, { type: 'ended' })
    expect(answerOf(cut).outcome).toBe('interrupted')
  })

  it('leaves a finished answer alone when the stream then closes', () => {
    const done = run(
      { type: 'send', id: 'm1', text: 'x' },
      event({ type: 'turn.done', outcome: 'limit' })
    )
    expect(conversationReducer(done, { type: 'ended' })).toBe(done)
    expect(answerOf(done).outcome).toBe('limit')
  })

  it('tracks a view state, resets and loads a thread', () => {
    const state = run(
      { type: 'send', id: 'm1', text: 'x' },
      {
        type: 'viewState',
        messageId: 'm1-answer',
        viewState: { kind: 'undone' },
      }
    )
    expect(answerOf(state).viewState).toEqual({ kind: 'undone' })
    expect(conversationReducer(state, { type: 'reset' })).toBe(
      EMPTY_CONVERSATION
    )

    const messages = readThreadMessages({
      messages: [
        { role: 'user', text: 'Q' },
        {
          role: 'assistant',
          text: 'R [[U1]]',
          refs: { U1: { label: 'A', entity: 'user', id: '1' } },
          view: { entity: 'user', spec: emptyListSpec('user'), title: 'V' },
        },
        { role: 'system', text: 'hidden' },
      ],
    })
    const loaded = conversationReducer(state, {
      type: 'loaded',
      threadId: 't9',
      messages,
    })
    expect(loaded.threadId).toBe('t9')
    expect(loaded.messages).toHaveLength(2)
    expect(loaded.messages[1]).toMatchObject({
      role: 'assistant',
      status: 'done',
      outcome: 'view',
      viewState: { kind: 'offered' },
      view: { title: 'V' },
    })
  })
})
