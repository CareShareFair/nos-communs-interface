import type { TFunction } from 'i18next'
import { describe, expect, it, vi } from 'vitest'

import { emptyListSpec, type ListSpec } from '../../core/listSpec'
import { exportFailureMessage } from '../exportMessages'
import {
  buildListExportRequest,
  exportFilenameOf,
  ListExportError,
  type ListExportFailure,
  runListExport,
} from '../listExport'

const AUTH = { token: 'jwt', language: 'fr' }
const API = 'http://api.test'

const spec: ListSpec = {
  ...emptyListSpec('user'),
  filters: [{ field: 'enabled', op: 'in', values: ['false', 'true', 'false'] }],
  sort: [{ field: 'createdAt', dir: 'desc' }],
  groupBy: 'enabled',
}

const csv = (headers: Record<string, string> = {}, status = 200) =>
  new Response('\uFEFFid;firstname\r\n', {
    status,
    headers: { 'Content-Type': 'text/csv; charset=utf-8', ...headers },
  })

const json = (body: unknown, status: number, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  })

/** Runs an export against a canned answer and returns what it threw. */
const failureFor = async (response: Response): Promise<ListExportFailure> => {
  const error = await runListExport({
    apiUrl: API,
    spec,
    auth: AUTH,
    ignoredCount: 0,
    fetchImpl: vi.fn().mockResolvedValue(response),
  }).catch((caught: unknown) => caught)
  expect(error).toBeInstanceOf(ListExportError)
  return (error as ListExportError).failure
}

describe('the list export request', () => {
  it('posts the canonical spec to the entity export, with the admin token', () => {
    const { url, init } = buildListExportRequest(API, spec, AUTH)
    expect(url).toBe('http://api.test/admin/lists/user/export')
    expect(init.method).toBe('POST')
    const headers = init.headers as Record<string, string>
    expect(headers.Authorization).toBe('Bearer jwt')
    expect(headers['Content-Type']).toBe('application/json')
    expect(headers['accept-language']).toBe('fr')
    // Canonical: values of a set deduplicated and sorted, defaults left out; no columns.
    expect(JSON.parse(init.body as string)).toEqual({
      spec: {
        v: 1,
        entity: 'user',
        filters: [{ field: 'enabled', op: 'in', values: ['false', 'true'] }],
        sort: [{ field: 'createdAt', dir: 'desc' }],
        groupBy: 'enabled',
      },
    })
  })

  it('names columns only when the viewer chose some, and never adds the e-mail', () => {
    const plain = JSON.parse(
      buildListExportRequest(API, emptyListSpec('user'), AUTH).init
        .body as string
    )
    expect(plain).toEqual({ spec: { v: 1, entity: 'user' } })

    const chosen = JSON.parse(
      buildListExportRequest(
        API,
        { ...emptyListSpec('user'), columns: ['lastname', 'city'] },
        AUTH
      ).init.body as string
    )
    expect(chosen.spec.columns).toEqual(['lastname', 'city'])
    expect(chosen.columns).toBeUndefined()
  })

  it('sends no Authorization header without a token', () => {
    const { init } = buildListExportRequest(API, spec, { language: 'en' })
    expect(init.headers).not.toHaveProperty('Authorization')
  })
})

describe('running an export', () => {
  it('refuses a list whose URL lost a part, without calling the server', async () => {
    const fetchImpl = vi.fn()
    const error = await runListExport({
      apiUrl: API,
      spec,
      auth: AUTH,
      ignoredCount: 2,
      fetchImpl,
    }).catch((caught: unknown) => caught)
    expect((error as ListExportError).failure).toEqual({
      kind: 'incomplete',
      count: 2,
    })
    expect(fetchImpl).not.toHaveBeenCalled()
  })

  it('returns the file, its name and the counters of the headers', async () => {
    const result = await runListExport({
      apiUrl: API,
      spec,
      auth: AUTH,
      ignoredCount: 0,
      fetchImpl: vi.fn().mockResolvedValue(
        csv({
          'Content-Disposition':
            'attachment; filename="admin-user-2026-11-26-113000.csv"',
          'X-Export-Row-Count': '61234',
          'X-Export-Max-Rows': '50000',
          'X-Export-Truncated': 'true',
        })
      ),
    })
    expect(result.filename).toBe('admin-user-2026-11-26-113000.csv')
    expect(result.rowCount).toBe(61234)
    expect(result.maxRows).toBe(50000)
    expect(result.truncated).toBe(true)
    // jsdom's Blob cannot be read back: its size says the body came through.
    expect(result.blob.size).toBeGreaterThan(0)
  })

  it('reads a full export as not truncated, and makes up a name when none is given', async () => {
    const result = await runListExport({
      apiUrl: API,
      spec,
      auth: AUTH,
      ignoredCount: 0,
      fetchImpl: vi
        .fn()
        .mockResolvedValue(
          csv({ 'X-Export-Row-Count': '12', 'X-Export-Truncated': 'false' })
        ),
    })
    expect(result.truncated).toBe(false)
    expect(result.rowCount).toBe(12)
    expect(result.filename).toMatch(/^admin-user-\d{4}-\d{2}-\d{2}-\d{6}\.csv$/)
  })

  it('maps a 429 to its delay, from the header or else the body', async () => {
    expect(
      await failureFor(json({ retryAfter: 30 }, 429, { 'Retry-After': '42' }))
    ).toEqual({ kind: 'rate_limited', retryAfter: 42 })
    expect(await failureFor(json({ retryAfter: 125 }, 429))).toEqual({
      kind: 'rate_limited',
      retryAfter: 125,
    })
    expect(await failureFor(json({}, 429))).toEqual({
      kind: 'rate_limited',
      retryAfter: null,
    })
  })

  it('maps a 422 to its violations', async () => {
    expect(
      await failureFor(
        json(
          {
            message: 'Invalid',
            violations: [
              { path: 'spec.filters[0].op', code: 'op_not_allowed' },
              'junk',
            ],
          },
          422
        )
      )
    ).toEqual({
      kind: 'invalid',
      violations: [{ path: 'spec.filters[0].op', code: 'op_not_allowed' }],
    })
  })

  it('maps the other refusals and a network failure', async () => {
    expect(await failureFor(json({}, 401))).toEqual({ kind: 'unauthenticated' })
    expect(await failureFor(json({}, 403))).toEqual({ kind: 'forbidden' })
    expect(await failureFor(json({ message: 'x' }, 404))).toEqual({
      kind: 'not_found',
    })
    expect(await failureFor(new Response('boom', { status: 500 }))).toEqual({
      kind: 'failed',
      status: 500,
    })

    const offline = await runListExport({
      apiUrl: API,
      spec,
      auth: AUTH,
      ignoredCount: 0,
      fetchImpl: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    }).catch((caught: unknown) => caught)
    expect((offline as ListExportError).failure).toEqual({ kind: 'failed' })
  })
})

describe('the export file name', () => {
  it('reads it from Content-Disposition, quoted or not', () => {
    expect(exportFilenameOf('attachment; filename="a.csv"', 'user')).toBe(
      'a.csv'
    )
    expect(exportFilenameOf('attachment; filename=b.csv', 'user')).toBe('b.csv')
    expect(
      exportFilenameOf(null, 'user', new Date('2026-11-26T10:30:00Z'))
    ).toBe('admin-user-2026-11-26-103000.csv')
  })
})

describe('the export messages', () => {
  // Echoes the key and its options: the wording lives in the translations.
  const t = ((key: string, options?: Record<string, unknown>) =>
    options ? `${key} ${JSON.stringify(options)}` : key) as unknown as TFunction

  it('states why an incomplete list is not exported', () => {
    expect(exportFailureMessage({ kind: 'incomplete', count: 1 }, t)).toBe(
      'admin:list.export.incomplete {"count":1}'
    )
  })

  it('says how long to wait, in seconds then minutes', () => {
    expect(
      exportFailureMessage({ kind: 'rate_limited', retryAfter: 45 }, t)
    ).toContain('admin:list.export.seconds {\\"count\\":45}')
    expect(
      exportFailureMessage({ kind: 'rate_limited', retryAfter: 125 }, t)
    ).toContain('admin:list.export.minutes {\\"count\\":3}')
    expect(
      exportFailureMessage({ kind: 'rate_limited', retryAfter: null }, t)
    ).toBe('admin:list.export.rateLimitedLater')
  })

  it('names the refused criteria', () => {
    expect(
      exportFailureMessage(
        {
          kind: 'invalid',
          violations: [{ path: 'spec.filters[0].op', code: 'op_not_allowed' }],
        },
        t
      )
    ).toBe(
      'admin:list.export.invalid {"count":1,"details":"spec.filters[0].op (op_not_allowed)"}'
    )
    expect(exportFailureMessage({ kind: 'invalid', violations: [] }, t)).toBe(
      'admin:list.export.invalidUnknown'
    )
  })
})
