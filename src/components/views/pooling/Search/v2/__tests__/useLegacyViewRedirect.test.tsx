import { renderHook, waitFor } from '@testing-library/react'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import React, { useCallback } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { useSearchParamsV2 } from '../searchParams'
import {
  legacyViewSuccessor,
  useLegacyViewRedirect,
} from '../useLegacyViewRedirect'
import { parseUrl } from './parseUrl'

describe('legacy views', () => {
  it('reads the former list as the grid and the former mixed view as the map', () => {
    expect(parseUrl('/pooling?view=list').view).toBe('grid')
    expect(parseUrl('/pooling?view=mixed').view).toBe('map')
    expect(parseUrl('/pooling?view=map').view).toBe('map')
    expect(parseUrl('/pooling?view=table').view).toBe('grid')
  })

  it('names the successor of a legacy value only', () => {
    expect(legacyViewSuccessor('list')).toBe('grid')
    expect(legacyViewSuccessor('mixed')).toBe('map')
    expect(legacyViewSuccessor('map')).toBeNull()
    expect(legacyViewSuccessor('grid')).toBeNull()
    expect(legacyViewSuccessor('toString')).toBeNull()
    expect(legacyViewSuccessor(null)).toBeNull()
  })
})

/** Mount the redirect on `/pooling?<search>` and return the URL updates nuqs flushed. */
const mount = (search: string) => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
  renderHook(
    () => {
      const [, update] = useSearchParamsV2()
      const fix = useCallback(
        (view: 'grid' | 'map') => void update({ view }, { history: 'replace' }),
        [update]
      )
      useLegacyViewRedirect(fix)
    },
    {
      wrapper: ({ children }) => (
        <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
          {children}
        </NuqsTestingAdapter>
      ),
    }
  )

  return onUrlUpdate
}

describe('useLegacyViewRedirect', () => {
  it('rewrites view=list as the default grid, in place, keeping the page', async () => {
    const onUrlUpdate = mount('q=barnum&view=list&page=2')

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    const { searchParams, options } = onUrlUpdate.mock.calls[0][0]
    expect(searchParams.get('view')).toBeNull()
    expect(searchParams.get('q')).toBe('barnum')
    expect(searchParams.get('page')).toBe('2')
    expect(options.history).toBe('replace')
  })

  it('rewrites view=mixed as view=map', async () => {
    const onUrlUpdate = mount('view=mixed')

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    expect(onUrlUpdate.mock.calls[0][0].searchParams.get('view')).toBe('map')
  })

  it('leaves a current view alone', async () => {
    const onUrlUpdate = mount('view=map')

    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(onUrlUpdate).not.toHaveBeenCalled()
  })
})
