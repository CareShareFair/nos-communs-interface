import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const pathname = vi.hoisted(() => ({ current: '/' }))

vi.mock('@/routing', async () => {
  const actual = await vi.importActual<typeof import('@/routing')>('@/routing')
  return { ...actual, useLocation: () => ({ pathname: pathname.current }) }
})

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    user: {
      networkMemberships: {
        edges: [{ node: { network: { slug: 'atelier', name: 'Atelier' } } }],
      },
      circleMemberships: {
        edges: [{ node: { circle: { slug: 'getigne', name: 'Gétigné' } } }],
      },
    },
  }),
}))

const stored = vi.hoisted(() => ({
  current: {
    contextSlug: null as string | null,
    contextName: null as string | null,
    isCircle: false,
    isNetwork: false,
  },
}))

vi.mock('@/hooks/useContext', () => ({ useContext: () => stored.current }))

vi.mock('@/hooks/featureFlags', () => ({
  useContractTemplatesFeature: () => true,
  useWhiteLabelFeature: () => true,
  useNewSearchFeature: () => true,
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import { useContextRail, useUserMenuRail } from '../useContextRail'

const rowsOf = (rail: ReturnType<typeof useUserMenuRail>) =>
  rail.sections.flatMap((section) => section.entries.map((entry) => entry.key))

const menuAt = (at: string) => {
  pathname.current = at
  return renderHook(() => useUserMenuRail()).result.current
}

const inNetwork = (slug: string, name: string) => {
  stored.current = {
    contextSlug: slug,
    contextName: name,
    isCircle: false,
    isNetwork: true,
  }
}

/**
 * The user menu is the rail, for the same space: the one the URL names, else the stored context.
 */
describe('useUserMenuRail', () => {
  beforeEach(() => {
    pathname.current = '/'
    stored.current = {
      contextSlug: null,
      contextName: null,
      isCircle: false,
      isNetwork: false,
    }
  })

  it('shows the same rows as the rail for the same space', () => {
    for (const at of ['/', '/n/atelier/members', '/c/getigne', '/my/lists']) {
      expect(rowsOf(menuAt(at))).toEqual(rowsOf(railAt(at)))
    }
  })

  it('follows the object named by the URL', () => {
    const menu = menuAt('/n/atelier/members')

    expect(menu.sections.flatMap((s) => s.entries.map((e) => e.to))).toContain(
      '/n/atelier/materials'
    )
  })

  it('follows the stored context where the URL names no space', () => {
    // Logged in within a network, one lands on `/`: the menu must be the network's, not the
    // personal one, and Réglages must open onto the network's screens.
    inNetwork('vega', 'VEGA')

    for (const at of ['/', '/pooling']) {
      const menu = menuAt(at)

      expect(
        menu.sections.flatMap((s) => s.entries.map((e) => e.to))
      ).toContain('/n/vega/materials')
      expect(menu.door?.behind?.label).toBe('VEGA')
      expect(menu.door?.behind?.entries[0]?.key).toBe('n-vega-general')
      expect(rowsOf(menu)).toEqual(rowsOf(railAt(at)))
    }
  })

  it('lets the URL win over the stored context', () => {
    inNetwork('vega', 'VEGA')

    expect(menuAt('/n/atelier/materials').door?.behind?.label).toBe('Atelier')
    expect(
      menuAt('/my/materials').door?.behind?.entries.map((e) => e.key)
    ).toEqual(['profile', 'preferences'])
  })

  it('keeps the work rows and the door on a settings screen, where the rail swaps', () => {
    // The rail is a mode; the menu is not. Standing in the white-label screen must not cost the
    // menu its door, which is the one row that opens the other settings screens.
    const menu = menuAt('/n/atelier/settings/white-label')

    expect(rowsOf(menu)).toEqual(rowsOf(menuAt('/n/atelier')))
    expect(menu.door).toBeDefined()

    expect(railAt('/n/atelier/settings/white-label').door).toBeUndefined()
  })

  it('lists the network documents screen among the settings, between webhooks and white label', () => {
    const keys =
      menuAt('/n/atelier/materials').door?.behind?.entries.map((e) => e.key) ??
      []
    expect(keys.indexOf('n-atelier-documents')).toBeGreaterThan(
      keys.indexOf('n-atelier-webhooks')
    )
    expect(keys.indexOf('n-atelier-documents')).toBeLessThan(
      keys.indexOf('n-atelier-whiteLabel')
    )
  })

  it('carries the current object settings behind the door', () => {
    const behind = menuAt('/n/atelier/materials').door?.behind

    // The settings screens the chevron promises; documents sits with the other Signature screens.
    expect(behind?.entries.map((entry) => entry.key)).toEqual([
      'n-atelier-general',
      'n-atelier-sso',
      'n-atelier-webhooks',
      'n-atelier-documents',
      'n-atelier-whiteLabel',
      'n-atelier-subscription',
    ])
    expect(behind?.label).toBe('Atelier')
  })

  it('follows the object, so a community offers its own four', () => {
    const behind = menuAt('/c/getigne/materials').door?.behind

    expect(behind?.entries.map((entry) => entry.key)).toEqual([
      'c-getigne-general',
      'c-getigne-media',
      'c-getigne-insurance',
      'c-getigne-bookingDocuments',
    ])
  })

  it('falls back to the account settings outside any object', () => {
    const behind = menuAt('/my/materials').door?.behind

    expect(behind?.entries.map((entry) => entry.key)).toEqual([
      'profile',
      'preferences',
    ])
  })

  it('never leaves the door without a submenu, so the chevron never over-promises', () => {
    for (const at of [
      '/',
      '/n/atelier',
      '/c/getigne',
      '/my/lists',
      '/pooling',
    ]) {
      const door = menuAt(at).door
      expect(door?.behind?.entries.length ?? 0).toBeGreaterThan(0)
    }
  })
})

/** Not `use`-prefixed on purpose: it is a test helper, and the lint rule reads names. */
const railAt = (at: string) => {
  pathname.current = at
  return renderHook(() => useContextRail()).result.current
}
