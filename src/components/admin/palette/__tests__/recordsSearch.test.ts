import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  AdminPaletteSearchCirclesDocument,
  AdminPaletteSearchNetworksDocument,
  AdminPaletteSearchUsersDocument,
} from '@/graphql/api/generated'

import { RECORDS_DEBOUNCE_MS, searchRecords } from '../recordsSearch'

const answers = new Map<unknown, unknown>([
  [
    AdminPaletteSearchUsersDocument,
    {
      adminUsers: {
        edges: [
          {
            node: {
              id: '/api/users/1',
              slug: 'jeanne-dupont',
              firstname: 'Jeanne',
              lastname: 'Dupont',
              email: 'jeanne@example.org',
            },
          },
        ],
      },
    },
  ],
  [
    AdminPaletteSearchCirclesDocument,
    {
      adminCircles: {
        edges: [
          {
            node: {
              id: '/api/circles/2',
              slug: 'dupont-club',
              name: 'Dupont club',
              city: 'Lille',
            },
          },
        ],
      },
    },
  ],
  [
    AdminPaletteSearchNetworksDocument,
    {
      adminNetworks: {
        edges: [
          {
            node: {
              id: '/api/networks/3',
              slug: 'reseau',
              name: 'Réseau Dupont',
            },
          },
        ],
      },
    },
  ],
])

const makeClient = () => ({
  query: vi.fn(async ({ query }: { query: unknown; variables?: unknown }) => ({
    data: answers.get(query),
  })),
})

describe('searchRecords', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('waits for the pause, then queries the three entities in parallel, five rows each', async () => {
    const client = makeClient()
    const result = searchRecords(
      client as never,
      ' dupont ',
      new AbortController().signal
    )

    await vi.advanceTimersByTimeAsync(RECORDS_DEBOUNCE_MS - 1)
    expect(client.query).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(client.query).toHaveBeenCalledTimes(3)
    expect(
      client.query.mock.calls.map(([options]) => options.variables)
    ).toEqual([
      { searchTerms: 'dupont', first: 5 },
      { searchTerms: 'dupont', first: 5 },
      { name: 'dupont', first: 5 },
    ])

    expect(await result).toEqual([
      expect.objectContaining({
        kind: 'user',
        label: 'Jeanne Dupont',
        detail: 'jeanne@example.org',
      }),
      expect.objectContaining({
        kind: 'community',
        label: 'Dupont club',
        detail: 'Lille',
      }),
      expect.objectContaining({ kind: 'network', label: 'Réseau Dupont' }),
    ])
  })

  it('searches nothing for one letter', async () => {
    const client = makeClient()
    expect(
      await searchRecords(client as never, 'd', new AbortController().signal)
    ).toEqual([])
    expect(client.query).not.toHaveBeenCalled()
  })

  it('sends nothing when a newer keystroke aborts it during the pause', async () => {
    const client = makeClient()
    const controller = new AbortController()
    const result = searchRecords(client as never, 'dupont', controller.signal)
    const settled = expect(result).rejects.toBeDefined()

    await vi.advanceTimersByTimeAsync(RECORDS_DEBOUNCE_MS / 2)
    controller.abort()
    await settled
    await vi.advanceTimersByTimeAsync(RECORDS_DEBOUNCE_MS)
    expect(client.query).not.toHaveBeenCalled()
  })

  it('passes the signal to the requests and keeps the kinds that answered', async () => {
    const client = makeClient()
    client.query.mockImplementationOnce(async () => {
      throw new Error('users down')
    })
    const controller = new AbortController()
    const result = searchRecords(client as never, 'dupont', controller.signal)
    await vi.advanceTimersByTimeAsync(RECORDS_DEBOUNCE_MS)

    expect(client.query.mock.calls[1][0]).toMatchObject({
      context: { fetchOptions: { signal: controller.signal } },
    })
    expect((await result).map(({ kind }) => kind)).toEqual([
      'community',
      'network',
    ])
  })
})
