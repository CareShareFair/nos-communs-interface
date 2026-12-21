import { describe, expect, it, vi } from 'vitest'

import { emptyListSpec } from '../../core/listSpec'
import {
  deleteSavedView,
  readImportReport,
  readServerView,
  updateSavedView,
  viewBody,
} from '../savedViewsApi'

const auth = { apiUrl: 'https://api.test', token: 'jwt', language: 'fr' }

const raw = {
  id: '0193',
  entity: 'user',
  name: '  Comptes   désactivés ',
  spec: {
    entity: 'user',
    v: 1,
    filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
  },
  specComplete: true,
  visibility: 'team',
  pinned: true,
  position: 3,
  signalThreshold: 10,
  owner: { id: 'u1', name: 'Leny' },
  mine: false,
  canEdit: false,
  createdAt: '2026-12-05T10:00:00+00:00',
  updatedAt: '2026-12-05T10:00:00+00:00',
}

describe('savedViewsApi readers', () => {
  it('reads a view, its spec canonical whatever the key order', () => {
    expect(readServerView(raw)).toEqual({
      ...raw,
      name: 'Comptes désactivés',
      spec: {
        v: 1,
        entity: 'user',
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      },
    })
  })

  it('marks a view whose spec lost a part as degraded, and drops garbage', () => {
    expect(readServerView({ ...raw, specComplete: false })?.specComplete).toBe(
      false
    )
    const broken = readServerView({
      ...raw,
      spec: {
        v: 1,
        entity: 'user',
        filters: [{ field: 'enabled', op: 'nope', values: ['x'] }],
      },
    })
    expect(broken?.specComplete).toBe(false)
    expect(readServerView({ ...raw, entity: 'planet' })).toBeNull()
    expect(readServerView({ ...raw, name: '   ' })).toBeNull()
    expect(readServerView({ ...raw, spec: 'nope' })).toBeNull()
    expect(
      readServerView({ ...raw, visibility: 'world', signalThreshold: -2 })
    ).toMatchObject({ visibility: 'private', signalThreshold: null })
  })

  it('reads an import report', () => {
    expect(
      readImportReport({
        created: [raw, { id: 'bad' }],
        skipped: [{ index: 1, reason: 'duplicate' }],
        refused: [
          {
            index: 2,
            violations: [
              {
                path: 'views[2].spec.filters[0].field',
                code: 'unknown_field',
                allowed: ['a'],
              },
            ],
          },
        ],
      })
    ).toMatchObject({
      created: [{ id: '0193' }],
      skipped: [1],
      refused: [
        {
          index: 2,
          violations: [
            {
              path: 'views[2].spec.filters[0].field',
              code: 'unknown_field',
              allowed: ['a'],
            },
          ],
        },
      ],
    })
  })

  it('sends only the keys given, the spec canonical', () => {
    expect(viewBody({ pinned: false })).toEqual({ pinned: false })
    expect(
      viewBody({
        name: ' A  b ',
        spec: emptyListSpec('user'),
        signalThreshold: null,
      })
    ).toEqual({
      name: 'A b',
      spec: { v: 1, entity: 'user' },
      signalThreshold: null,
    })
  })
})

describe('savedViewsApi calls', () => {
  it('patches a view and throws the server code on a refusal', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(raw), { status: 200 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'not_owner', message: 'no' }), {
          status: 403,
        })
      )
    const view = await updateSavedView(
      '0193',
      { pinned: true },
      auth,
      fetchMock
    )
    expect(view.id).toBe('0193')
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.test/admin/saved-views/0193'
    )
    expect(fetchMock.mock.calls[0][1]).toMatchObject({
      method: 'PATCH',
      body: '{"pinned":true}',
    })
    await expect(
      deleteSavedView('0193', auth, fetchMock)
    ).rejects.toMatchObject({
      status: 403,
      code: 'not_owner',
    })
  })
})
