import { describe, expect, it } from 'vitest'

import { emptyStateActions } from '../emptyStateActions'
import { appliedSearchKeys, toSearchMaterialsVariables } from '../searchArgs'
import type { SearchState } from '../searchParams'
import { parseUrl } from './parseUrl'

const MY_CIRCLES = new Set(['lvc'])

/** Actions of a URL as the page computes them: from what was actually sent to the API. */
const actionsOf = (url: string) => {
  const state = parseUrl(url)

  return emptyStateActions(
    state,
    appliedSearchKeys(toSearchMaterialsVariables(state, MY_CIRCLES))
  )
}

describe('emptyStateActions', () => {
  it('offers nothing when no criterion narrows the search', () => {
    expect(actionsOf('/pooling?q=barnum')).toEqual([])
    expect(actionsOf('/pooling?in=all')).toEqual([])
  })

  it('offers one action per narrowing criterion sent, in order', () => {
    const actions = actionsOf('/pooling?cat=mobilier&in=c:lvc')

    expect(actions.map((action) => action.id)).toEqual([
      'allCategories',
      'allAccess',
    ])
  })

  it('builds the patch that relaxes each criterion sent', () => {
    const byId = Object.fromEntries(
      actionsOf('/pooling?cat=mobilier&in=c:lvc').map((action) => [
        action.id,
        action,
      ])
    )

    expect(byId.allCategories.patch).toEqual({ cat: null })
    expect(byId.allAccess.patch).toEqual({ in: null })
  })

  it('offers nothing for criteria the API does not receive yet', () => {
    expect(
      actionsOf('/pooling?q=zzz&bbox=4,45,5,46&from=2026-06-14&to=2026-06-15')
    ).toEqual([])
  })

  it('offers a wider radius once the radius reaches the API', () => {
    expect(actionsOf('/pooling?radius=5')).toEqual([
      { id: 'widerRadius', patch: { radius: 10 }, labelValues: { radius: 10 } },
    ])
  })

  it('offers to include paid materials for a price criterion', () => {
    expect(actionsOf('/pooling?free=1')).toEqual([
      { id: 'includePaid', patch: { free: null } },
    ])
    expect(actionsOf('/pooling?budget=5')).toEqual([
      { id: 'includePaid', patch: { budget: null } },
    ])
    expect(actionsOf('/pooling?free=1&budget=5')).toEqual([
      { id: 'includePaid', patch: { free: null, budget: null } },
    ])
  })

  it('does not offer "all my access" for a scope that was not sent', () => {
    expect(actionsOf('/pooling?in=c:not-mine')).toEqual([])
  })

  it('offers "all my access" for a picked network', () => {
    expect(actionsOf('/pooling?in=n:velo-reseau')).toEqual([
      { id: 'allAccess', patch: { in: null } },
    ])
  })

  it('relaxes dates, radius and price once they reach the API', () => {
    const state = parseUrl(
      '/pooling?from=2026-06-14&to=2026-06-15&radius=12&free=1'
    )
    const applied = new Set<keyof SearchState>(['from', 'to', 'radius', 'free'])
    const byId = Object.fromEntries(
      emptyStateActions(state, applied).map((action) => [action.id, action])
    )

    expect(Object.keys(byId)).toEqual([
      'flexibleDates',
      'widerRadius',
      'includePaid',
    ])
    expect(byId.flexibleDates.patch).toEqual({ from: null, to: null })
    expect(byId.widerRadius.patch).toEqual({ radius: 24 })
    expect(byId.widerRadius.labelValues).toEqual({ radius: 24 })
    expect(byId.includePaid.patch).toEqual({ free: null })
  })
})
