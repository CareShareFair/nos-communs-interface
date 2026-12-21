import { describe, expect, it, vi } from 'vitest'

import { toCanonicalForm } from '../../list/core/canonicalise'
import { emptyListSpec, type ListSpec } from '../../list/core/listSpec'
import {
  type AssistantError,
  buildFilterRequest,
  fetchAssistantStatus,
  postAssistantFilter,
  readFilterAnswer,
} from '../assistantApi'
import { assistantErrorMessage } from '../assistantView'

const displayed: ListSpec = {
  ...emptyListSpec('user'),
  search: 'dupont',
  filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
}

const returned = {
  v: 1,
  entity: 'user',
  filters: [{ field: 'createdAt', op: 'last', values: ['30d'] }],
}

const auth = { apiUrl: 'https://api.test', token: 'jwt', language: 'fr-FR' }

const jsonResponse = (status: number, body: unknown, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

describe('buildFilterRequest', () => {
  it('sends the entity, the canonical spec, the trimmed text and the short locale only', () => {
    const request = buildFilterRequest(
      displayed,
      '  comptes récents  ',
      'fr-FR'
    )
    expect(Object.keys(request).sort()).toEqual([
      'entity',
      'locale',
      'spec',
      'text',
    ])
    expect(request).toEqual({
      entity: 'user',
      spec: toCanonicalForm(displayed),
      text: 'comptes récents',
      locale: 'fr',
    })
  })
})

describe('postAssistantFilter', () => {
  it('posts the body with the bearer token and reads a view', async () => {
    const fetchImpl = vi.fn(async () =>
      jsonResponse(200, {
        spec: returned,
        title: 'Inscrits depuis 30 jours',
        count: 12,
        explanation: null,
      })
    )
    const request = buildFilterRequest(displayed, 'récents', 'fr')
    const outcome = await postAssistantFilter(request, auth, {
      fetchImpl: fetchImpl as unknown as typeof fetch,
    })

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ]
    expect(url).toBe('https://api.test/admin/assistant/filter')
    expect(init.method).toBe('POST')
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer jwt',
      'Content-Type': 'application/json',
    })
    expect(JSON.parse(init.body as string)).toEqual(request)
    expect(outcome).toMatchObject({
      kind: 'view',
      title: 'Inscrits depuis 30 jours',
      count: 12,
      spec: { entity: 'user', filters: [{ field: 'createdAt' }] },
    })
  })

  it('reads the Retry-After header of a 429 without a body', async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response('', { status: 429, headers: { 'Retry-After': '90' } })
    )
    const outcome = await postAssistantFilter(
      buildFilterRequest(displayed, 'x', 'fr'),
      auth,
      { fetchImpl: fetchImpl as unknown as typeof fetch }
    )
    expect(outcome).toEqual({
      kind: 'error',
      error: { kind: 'rate_limited', retryAfter: 90 },
    })
  })

  it('turns a network failure into an error, and a timeout into its own', async () => {
    const failing = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(
      await postAssistantFilter(
        buildFilterRequest(displayed, 'x', 'fr'),
        auth,
        {
          fetchImpl: failing as unknown as typeof fetch,
        }
      )
    ).toEqual({ kind: 'error', error: { kind: 'network' } })

    const hanging = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_resolve, reject) =>
          init.signal?.addEventListener('abort', () =>
            reject(new DOMException('aborted', 'AbortError'))
          )
        )
    )
    expect(
      await postAssistantFilter(
        buildFilterRequest(displayed, 'x', 'fr'),
        auth,
        {
          fetchImpl: hanging as unknown as typeof fetch,
          timeoutMs: 5,
        }
      )
    ).toEqual({ kind: 'error', error: { kind: 'timeout' } })
  })
})

describe('readFilterAnswer', () => {
  it('reads a text-only answer', () => {
    expect(
      readFilterAnswer(200, { spec: null, explanation: 'Impossible.' }, 'user')
    ).toEqual({ kind: 'text', explanation: 'Impossible.' })
  })

  it('refuses a spec of another entity or an invalid one', () => {
    expect(
      readFilterAnswer(
        200,
        { spec: { ...returned, entity: 'network' } },
        'user'
      )
    ).toEqual({ kind: 'error', error: { kind: 'invalid_answer' } })
    expect(
      readFilterAnswer(
        200,
        { spec: { v: 1, entity: 'user', filters: 'x' } },
        'user'
      )
    ).toEqual({ kind: 'error', error: { kind: 'invalid_answer' } })
  })

  it.each([
    [
      422,
      { code: 'invalid_request', violations: [{ path: 'text' }] },
      { kind: 'invalid_text' },
    ],
    [
      422,
      { code: 'invalid_request', violations: [{ path: 'spec.filters[1].op' }] },
      { kind: 'invalid_spec' },
    ],
    [
      429,
      { code: 'rate_limited', retryAfter: 120 },
      { kind: 'rate_limited', retryAfter: 120 },
    ],
    [503, { code: 'unavailable' }, { kind: 'unavailable' }],
    [
      502,
      { code: 'busy', message: 'x', retryable: true },
      { kind: 'provider', code: 'busy', retryable: true },
    ],
    [403, {}, { kind: 'forbidden' }],
    [500, null, { kind: 'network' }],
  ])('maps %s to its error', (status, body, error) => {
    expect(readFilterAnswer(status, body, 'user')).toEqual({
      kind: 'error',
      error,
    })
  })
})

describe('assistantErrorMessage', () => {
  const t = ((key: string, options?: Record<string, unknown>) =>
    options ? `${key}:${JSON.stringify(options)}` : key) as never

  it.each<[AssistantError, string]>([
    [{ kind: 'invalid_text' }, 'admin:assistant.errors.invalidText'],
    [{ kind: 'invalid_spec' }, 'admin:assistant.errors.invalidSpec'],
    [
      { kind: 'rate_limited', retryAfter: 90 },
      'admin:assistant.errors.rateLimited:{"minutes":2}',
    ],
    [
      { kind: 'rate_limited', retryAfter: null },
      'admin:assistant.errors.rateLimitedLater',
    ],
    [{ kind: 'unavailable' }, 'admin:assistant.errors.unavailable'],
    [
      { kind: 'provider', code: 'misconfigured', retryable: false },
      'admin:assistant.errors.misconfigured',
    ],
    [
      { kind: 'provider', code: 'invalid_model_output', retryable: false },
      'admin:assistant.errors.noView',
    ],
    [
      { kind: 'provider', code: 'unavailable', retryable: true },
      'admin:assistant.errors.busy',
    ],
    [
      { kind: 'provider', code: 'request_rejected', retryable: false },
      'admin:assistant.errors.provider',
    ],
    [{ kind: 'timeout' }, 'admin:assistant.errors.timeout'],
  ])('says %j clearly', (error, message) => {
    expect(assistantErrorMessage(error, t)).toBe(message)
  })
})

describe('fetchAssistantStatus', () => {
  it('reads the status, and a failure as unavailable', async () => {
    const ok = vi.fn(async () =>
      jsonResponse(200, {
        available: true,
        provider: 'Anthropic',
        reason: null,
      })
    )
    expect(
      await fetchAssistantStatus(auth, ok as unknown as typeof fetch)
    ).toEqual({
      available: true,
      provider: 'Anthropic',
      reason: null,
    })
    expect((ok.mock.calls[0] as unknown as [string])[0]).toBe(
      'https://api.test/admin/assistant/status'
    )

    const ko = vi.fn(async () => jsonResponse(403, {}))
    expect(
      await fetchAssistantStatus(auth, ko as unknown as typeof fetch)
    ).toEqual({
      available: false,
      provider: null,
      reason: 'error',
    })
  })
})
