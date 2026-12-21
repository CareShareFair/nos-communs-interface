import { describe, expect, it, vi } from 'vitest'

import { toCanonicalForm } from '../../../list/core/canonicalise'
import { emptyListSpec, type ListSpec } from '../../../list/core/listSpec'
import type { Selection } from '../../../list/selection/selection'
import type { TurnEvent } from '../turnEvents'
import {
  buildTurnRequest,
  fetchThreads,
  isTurnPageSent,
  postTurn,
  readTurnRefusal,
  SEND_PAGE_CONTEXT,
  TURN_ROUTE_MAX,
  TURN_SELECTION_MAX,
} from '../turnsApi'

const auth = { apiUrl: 'https://api.test', token: 'jwt', language: 'fr-FR' }

const spec: ListSpec = {
  ...emptyListSpec('user'),
  filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
}

const selectionOf = (count: number): Selection =>
  new Map(
    Array.from({ length: count }, (_, i) => [
      `id-${i}`,
      { id: `id-${i}`, label: `Row ${i}` },
    ])
  )

const sse = (chunks: string[], init: ResponseInit = {}) => {
  const encoder = new TextEncoder()
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)))
      controller.close()
    },
  })
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
    ...init,
  })
}

describe('isTurnPageSent', () => {
  const uuid = '0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b'

  it('is true only for a uuid, or an IRI ending with one, with page context on', () => {
    expect(isTurnPageSent({ id: uuid })).toBe(SEND_PAGE_CONTEXT)
    expect(isTurnPageSent({ id: `/api/material_bookings/${uuid}` }, true)).toBe(
      true
    )
    expect(isTurnPageSent({ id: '/api/materials/perceuse' }, true)).toBe(false)
    expect(isTurnPageSent({ id: uuid }, false)).toBe(false)
    expect(isTurnPageSent(null, true)).toBe(false)
  })
})

describe('buildTurnRequest', () => {
  it('sends the entity, the canonical spec and the thread, never row labels', () => {
    const request = buildTurnRequest({
      list: { spec, peekId: 'u-42' },
      selection: selectionOf(3),
      text: '  Qui n’a jamais réservé ?  ',
      language: 'fr-FR',
      threadId: 't1',
    })
    expect(request).toEqual({
      threadId: 't1',
      text: 'Qui n’a jamais réservé ?',
      locale: 'fr',
      context: {
        entity: 'user',
        spec: toCanonicalForm(spec),
        selectionIds: ['id-0', 'id-1', 'id-2'],
        selectionTotal: 3,
        peekId: 'u-42',
      },
    })
    expect(JSON.stringify(request)).not.toContain('Row ')
  })

  it('caps the ids at 50 and keeps the total', () => {
    const { context } = buildTurnRequest({
      list: { spec },
      selection: selectionOf(120),
      text: 'x',
      language: 'en',
    })
    expect(context.selectionIds).toHaveLength(TURN_SELECTION_MAX)
    expect(context.selectionIds?.[49]).toBe('id-49')
    expect(context.selectionTotal).toBe(120)
  })

  it('sends an empty context on a page without a list, even with a stale selection', () => {
    const request = buildTurnRequest({
      list: null,
      selection: selectionOf(2),
      text: 'Top 10 des matériels les plus empruntés',
      language: 'fr',
    })
    expect(request.context).toEqual({})
  })

  it('leaves out an empty selection, a closed preview and a new thread', () => {
    const request = buildTurnRequest({
      list: { spec, peekId: null },
      selection: new Map(),
      text: 'x',
      language: 'fr',
      threadId: null,
    })
    expect(request).not.toHaveProperty('threadId')
    expect(Object.keys(request.context).sort()).toEqual(['entity', 'spec'])
  })
})

describe('buildTurnRequest: the page on screen', () => {
  it('sends the route and the record (kind and id, never its label) with the list', () => {
    const request = buildTurnRequest({
      list: { spec },
      text: 'x',
      language: 'fr',
      route: '/admin/networks/acme',
      page: {
        kind: 'network',
        id: '3F2A1C4E-8B7D-4E21-9A3B-5C6D7E8F9A0B',
        label: 'Acme',
      },
    } as Parameters<typeof buildTurnRequest>[0])
    expect(request.context).toEqual({
      route: '/admin/networks/acme',
      page: { kind: 'network', id: '3f2a1c4e-8b7d-4e21-9a3b-5c6d7e8f9a0b' },
      entity: 'user',
      spec: toCanonicalForm(spec),
    })
    expect(JSON.stringify(request)).not.toContain('Acme"')
  })

  it('sends only the route and the record on a page without a list', () => {
    const request = buildTurnRequest({
      list: null,
      text: 'x',
      language: 'fr',
      route: '/admin/users/jane/edit',
      page: {
        kind: 'booking',
        id: '/material_bookings/3f2a1c4e-8b7d-4e21-9a3b-5c6d7e8f9a0b',
      },
    })
    expect(request.context).toEqual({
      route: '/admin/users/jane/edit',
      page: { kind: 'booking', id: '3f2a1c4e-8b7d-4e21-9a3b-5c6d7e8f9a0b' },
    })
  })

  it('leaves out a record known by a slug IRI, and a route the server would refuse', () => {
    const request = (route: string) =>
      buildTurnRequest({
        list: null,
        text: 'x',
        language: 'fr',
        route,
        page: { kind: 'network', id: '/networks/acme' },
      }).context
    expect(request('/admin/networks/acme')).toEqual({
      route: '/admin/networks/acme',
    })
    expect(request(`/admin/${'a'.repeat(TURN_ROUTE_MAX)}`)).toEqual({})
    expect(request('/admin/\u0007')).toEqual({})
  })

  it('leaves both out when the flag is off (a back that refuses unknown keys)', () => {
    expect(SEND_PAGE_CONTEXT).toBe(true)
    const request = buildTurnRequest({
      list: null,
      text: 'x',
      language: 'fr',
      route: '/admin',
      page: { kind: 'booking', id: 'b-1' },
      sendPageContext: false,
    })
    expect(request.context).toEqual({})
  })
})

describe('postTurn', () => {
  const request = buildTurnRequest({
    list: { spec },
    text: 'x',
    language: 'fr',
  })

  it('posts with the bearer and hands over each event as it is read', async () => {
    const fetchImpl = vi.fn(async () =>
      sse([
        ': heartbeat\n\ndata: {"type":"turn.start","thread',
        'Id":"t1","turnId":"r1"}\n\ndata: {"type":"text.delta","text":"Bon',
        'jour"}\n\ndata: {"type":"bogus"}\n\ndata: {"type":"turn.done","outcome":"answer"}\n\n',
      ])
    )
    const events: TurnEvent[] = []
    const result = await postTurn(request, auth, {
      fetchImpl,
      onEvent: (event) => events.push(event),
    })
    expect(result).toEqual({ kind: 'streamed' })
    expect(events.map((event) => event.type)).toEqual([
      'turn.start',
      'text.delta',
      'turn.done',
    ])
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('https://api.test/admin/assistant/turns')
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer jwt'
    )
    expect(JSON.parse(init.body as string)).toEqual(request)
  })

  it('reads 404 as a back without turns, and JSON refusals', async () => {
    const respond = (
      status: number,
      body: object = {},
      headers: Record<string, string> = {}
    ) =>
      postTurn(request, auth, {
        onEvent: () => {},
        fetchImpl: async () =>
          new Response(JSON.stringify(body), {
            status,
            headers: { 'Content-Type': 'application/json', ...headers },
          }),
      })
    expect(await respond(404)).toEqual({ kind: 'missing' })
    expect(await respond(403)).toEqual({
      kind: 'refused',
      error: { kind: 'forbidden' },
    })
    expect(await respond(409)).toEqual({
      kind: 'refused',
      error: { kind: 'turn_running' },
    })
    expect(await respond(422, { violations: [] })).toEqual({
      kind: 'refused',
      error: { kind: 'invalid_text' },
    })
    expect(await respond(429, { retryAfter: 90 })).toEqual({
      kind: 'refused',
      error: { kind: 'rate_limited', retryAfter: 90 },
    })
    expect(await respond(503)).toEqual({
      kind: 'refused',
      error: { kind: 'unavailable' },
    })
    // A 200 that is not a stream is not trusted either.
    expect(await respond(200, { ok: true })).toEqual({
      kind: 'refused',
      error: { kind: 'network' },
    })
  })

  it('reads Retry-After when the body has no retryAfter', () => {
    expect(readTurnRefusal(429, {}, '120')).toEqual({
      kind: 'rate_limited',
      retryAfter: 120,
    })
  })

  it('stops reading when aborted, and rejects', async () => {
    const encoder = new TextEncoder()
    const controller = new AbortController()
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const body = new ReadableStream<Uint8Array>({
        start(stream) {
          stream.enqueue(
            encoder.encode('data: {"type":"text.delta","text":"a"}\n\n')
          )
          init?.signal?.addEventListener('abort', () =>
            stream.error(new DOMException('Aborted', 'AbortError'))
          )
        },
      })
      return new Response(body, {
        headers: { 'Content-Type': 'text/event-stream' },
      })
    })
    const events: TurnEvent[] = []
    const pending = postTurn(request, auth, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
      signal: controller.signal,
      onEvent: (event) => {
        events.push(event)
        controller.abort()
      },
    })
    await expect(pending).rejects.toThrow('Aborted')
    expect(events).toHaveLength(1)
    expect(fetchImpl.mock.calls[0][1]?.signal).toBe(controller.signal)
  })
})

describe('fetchThreads', () => {
  it('keeps the 20 latest well-formed threads', async () => {
    const rows = Array.from({ length: 25 }, (_, i) => ({
      id: `t${i}`,
      title: `T${i}`,
      updatedAt: '2026-11-27T10:00:00Z',
    }))
    const threads = await fetchThreads(
      auth,
      async () =>
        new Response(JSON.stringify([{ title: 'no id' }, ...rows]), {
          status: 200,
        })
    )
    expect(threads).toHaveLength(20)
    expect(threads[0]).toEqual({
      id: 't0',
      title: 'T0',
      updatedAt: '2026-11-27T10:00:00Z',
    })
  })
})
