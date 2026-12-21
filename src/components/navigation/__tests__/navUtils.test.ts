import { describe, expect, it } from 'vitest'

import type { NavSection } from '../nav.types'
import {
  resolveActiveEntry,
  resolveNavMode,
  resolveNavSpace,
} from '../navUtils'

const entry = (key: string, to: string) => ({ key, label: key, to })

/** The real network rail, which is where the interesting collisions live. */
const networkSections: NavSection[] = [
  { key: 'main', entries: [entry('dashboard', '/n/atelier')] },
  {
    key: 'object',
    label: 'Le réseau',
    entries: [
      entry('communities', '/n/atelier/communities'),
      entry('members', '/n/atelier/members'),
    ],
  },
]

const networkSettings: NavSection[] = [
  {
    key: 'network',
    label: 'Réseau Atelier',
    entries: [
      entry('general', '/n/atelier/settings'),
      entry('sso', '/n/atelier/settings/sso'),
      entry('webhooks', '/n/atelier/settings/webhooks'),
      entry('subscription', '/n/atelier/settings/subscription'),
    ],
  },
]

describe('resolveActiveEntry', () => {
  it('matches an exact path', () => {
    expect(
      resolveActiveEntry(networkSettings, '/n/atelier/settings')?.key
    ).toBe('general')
  })

  it('prefers the longest prefix, so a sibling under /settings wins over Général', () => {
    // "Abonnement" sits at /settings/subscription. Under a shorter-prefix rule it would never
    // be reachable — the entry above it would always win.
    expect(
      resolveActiveEntry(networkSettings, '/n/atelier/settings/subscription')
        ?.key
    ).toBe('subscription')
    expect(
      resolveActiveEntry(networkSettings, '/n/atelier/settings/sso')?.key
    ).toBe('sso')
  })

  it('lights the parent on a deep page — the thing the old rail could not do', () => {
    expect(
      resolveActiveEntry(
        networkSettings,
        '/n/atelier/settings/webhooks/abc/log/def'
      )?.key
    ).toBe('webhooks')
    expect(
      resolveActiveEntry(networkSections, '/n/atelier/members/ma-communaute')
        ?.key
    ).toBe('members')
  })

  it('compares whole segments, so /membersomething is not /members', () => {
    // It falls back to the dashboard, which legitimately covers the whole space — what must
    // not happen is "Membres" lighting up for a page that merely starts with those letters.
    expect(
      resolveActiveEntry(networkSections, '/n/atelier/membersomething')?.key
    ).toBe('dashboard')
  })

  it('does not let the dashboard swallow every page under the space', () => {
    // `/n/atelier` is a prefix of everything here; the longer entries must still win.
    expect(
      resolveActiveEntry(networkSections, '/n/atelier/communities')?.key
    ).toBe('communities')
    expect(resolveActiveEntry(networkSections, '/n/atelier')?.key).toBe(
      'dashboard'
    )
  })

  it('returns nothing when the URL belongs to no entry', () => {
    expect(
      resolveActiveEntry(networkSections, '/pooling/perceuse')
    ).toBeUndefined()
  })
})

describe('resolveNavMode', () => {
  it.each([
    '/n/atelier/settings',
    '/n/atelier/settings/sso',
    '/n/atelier/settings/webhooks/abc/log/def',
    '/n/atelier/settings/white-label',
    '/n/atelier/settings/subscription',
    '/c/getigne/settings',
    '/c/getigne/settings/media',
    '/c/getigne/settings/insurance',
    '/c/getigne/settings/booking-documents',
  ])('puts %s in the settings rail', (pathname) => {
    expect(resolveNavMode(pathname)).toBe('settings')
  })

  it('counts the account screens as settings even without the segment', () => {
    // They are settings by nature; moving them under /my/settings would break every existing
    // link for no gain.
    expect(resolveNavMode('/my/profile')).toBe('settings')
    expect(resolveNavMode('/my/preferences')).toBe('settings')
  })

  it.each([
    '/n/atelier',
    '/n/atelier/members',
    '/n/atelier/materials',
    '/c/getigne',
    '/my/materials',
    '/my/lists',
    '/pooling',
  ])('leaves %s in the work rail', (pathname) => {
    expect(resolveNavMode(pathname)).toBe('work')
  })

  it('does not mistake a word starting with "settings" for the segment', () => {
    expect(resolveNavMode('/my/settings-guide')).toBe('work')
  })
})

describe('resolveNavSpace', () => {
  it('reads the space from the address bar', () => {
    expect(resolveNavSpace('/n/atelier/members')).toEqual({
      kind: 'network',
      slug: 'atelier',
    })
    expect(resolveNavSpace('/c/getigne/settings/media')).toEqual({
      kind: 'community',
      slug: 'getigne',
    })
  })

  it('falls back to the user space when the URL names no object', () => {
    expect(resolveNavSpace('/my/materials')).toEqual({ kind: 'user' })
    expect(resolveNavSpace('/')).toEqual({ kind: 'user' })
  })

  it('falls back to the stored context where the URL names no space', () => {
    const vega = { kind: 'network' as const, slug: 'vega' }

    expect(resolveNavSpace('/', vega)).toEqual(vega)
    expect(resolveNavSpace('/pooling', vega)).toEqual(vega)
  })

  it('keeps the URL authoritative over the stored context', () => {
    const vega = { kind: 'network' as const, slug: 'vega' }

    expect(resolveNavSpace('/n/atelier', vega)).toEqual({
      kind: 'network',
      slug: 'atelier',
    })
    // `/my` is personal by definition, whatever the stored context says.
    expect(resolveNavSpace('/my/materials', vega)).toEqual({ kind: 'user' })
  })

  it('reads the slug of a workspace URL, which never aligns the stored context', () => {
    // Loading /n/a/materials while the stored context points at network b must still show
    // network a's rail — the address bar is what the person asked for.
    expect(resolveNavSpace('/n/a/materials/perceuse/calendar')).toEqual({
      kind: 'network',
      slug: 'a',
    })
  })
})
