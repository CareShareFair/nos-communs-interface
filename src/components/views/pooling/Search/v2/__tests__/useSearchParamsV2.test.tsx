import { act, renderHook, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  type SearchStatePatch,
  type SearchUpdateOptions,
  useSearchParamsV2,
} from '../searchParams'

/** Apply `patch` from `/pooling?<search>` and return the URL update nuqs flushed. */
const flushUpdate = async (
  patch: SearchStatePatch,
  search = 'q=barnum&page=3',
  options?: SearchUpdateOptions
): Promise<UrlUpdateEvent> => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
  const { result } = renderHook(() => useSearchParamsV2(), {
    wrapper: ({ children }) => (
      <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
        {children}
      </NuqsTestingAdapter>
    ),
  })

  await act(async () => {
    await result.current[1](patch, options)
  })
  await waitFor(() => expect(onUrlUpdate).toHaveBeenCalledTimes(1))

  return onUrlUpdate.mock.calls[0][0]
}

describe('useSearchParamsV2 history mode', () => {
  it.each<[string, SearchStatePatch]>([
    ['a sort change', { sort: 'price' }],
    ['a view change', { view: 'map' }],
    ['a fine-grained filter', { free: true }],
    ['a radius', { radius: 12 }],
    ['several filters at once', { free: true, nodeposit: true }],
  ])('replaces the history entry for %s', async (_, patch) => {
    const update = await flushUpdate(patch)

    expect(update.options.history).toBe('replace')
  })

  it.each<[string, SearchStatePatch]>([
    ['a new term', { q: 'chaises' }],
    ['a category', { cat: ['mobilier'] }],
    ['a scope', { in: ['c:lvc'] }],
    ['an explicit page', { page: 4 }],
    ['a term with a filter', { q: 'chaises', free: true }],
  ])('pushes a history entry for %s', async (_, patch) => {
    const update = await flushUpdate(patch)

    expect(update.options.history).toBe('push')
  })

  it('still restarts pagination on a replaced update', async () => {
    const update = await flushUpdate({ sort: 'price' })

    expect(update.searchParams.get('page')).toBeNull()
    expect(update.searchParams.get('sort')).toBe('price')
  })

  it('lets the caller replace a new-search update (automatic correction)', async () => {
    const update = await flushUpdate({ in: null }, 'in=c:lvc', {
      history: 'replace',
    })

    expect(update.options.history).toBe('replace')
    expect(update.searchParams.get('in')).toBeNull()
  })
})
