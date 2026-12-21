import { describe, expect, it } from 'vitest'

import {
  communityMembersHref,
  communityPendingHref,
  communityPeekHref,
} from '@/components/admin/communities/communityLinks'
import {
  decodeListUrl,
  listUrlParamsFrom,
} from '@/components/admin/list/core/urlCodec'

import {
  networkCommunitiesHref,
  networkCommunitiesSpec,
  networkMembersHref,
  networkMembersSpec,
  networkPeekHref,
} from '../networkLinks'

const decoded = (href: string, entity: 'user' | 'community' | 'network') => {
  const [path, search = ''] = href.split('?')
  return {
    path,
    ...decodeListUrl(entity, listUrlParamsFrom(new URLSearchParams(search))),
  }
}

describe('the cross-links of a network', () => {
  it('opens its communities: the spec its counter counts', () => {
    const link = decoded(networkCommunitiesHref('reseau-lille'), 'community')
    expect(link.path).toBe('/admin/communities')
    expect(link.isComplete).toBe(true)
    expect(link.spec).toEqual(networkCommunitiesSpec('reseau-lille'))
    expect(link.spec.filters).toContainEqual({
      field: 'networkSlug',
      op: 'eq',
      values: ['reseau-lille'],
    })
  })

  it('opens its members, validated in one of its communities', () => {
    const link = decoded(networkMembersHref('reseau-lille'), 'user')
    expect(link.path).toBe('/admin/users')
    expect(link.spec).toEqual(networkMembersSpec('reseau-lille'))
    expect(link.spec.filters).toContainEqual({
      field: 'network',
      op: 'in',
      values: ['reseau-lille'],
    })
  })

  it('opens a record in the preview of its list', () => {
    expect(networkPeekHref('/api/networks/1')).toBe(
      '/admin/networks?peek=%2Fapi%2Fnetworks%2F1'
    )
    expect(communityPeekHref('/api/circles/2')).toBe(
      '/admin/communities?peek=%2Fapi%2Fcircles%2F2'
    )
  })
})

describe('the cross-links of a community', () => {
  it('opens its members and its pending requests', () => {
    const members = decoded(communityMembersHref('club'), 'user')
    expect(members.spec.filters).toEqual([
      { field: 'community', op: 'in', values: ['club'] },
      { field: 'membershipStatus', op: 'in', values: ['ok'] },
    ])
    const pending = decoded(communityPendingHref('club'), 'user')
    expect(pending.spec.filters).toContainEqual({
      field: 'membershipStatus',
      op: 'in',
      values: ['pending'],
    })
  })
})
