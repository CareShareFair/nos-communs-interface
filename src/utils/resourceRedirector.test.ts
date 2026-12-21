import { CommunitiesRoutes, PoolingRoutes } from '@/routes/_hooks/routes.enum'

import { getRedirectConfig } from './resourceRedirector'

describe('getRedirectConfig', () => {
  it('returns pooling new route for addMaterial action', () => {
    const cfg = getRedirectConfig('', 'addMaterial')
    expect(cfg).not.toBeNull()
    expect(cfg?.route).toBe(PoolingRoutes.New)
  })

  it('opens the licence page of a network from the licence e-mails', () => {
    const cfg = getRedirectConfig('/networks/vega', 'subscription', null)
    expect(cfg?.route).toBe('/n/vega/settings/subscription')
    expect(cfg?.requiresContextSwitch).toBe(true)
    expect(cfg?.contextIri).toBe('/networks/vega')
  })

  it('returns community networks route for circle IRI and networks action', () => {
    const cfg = getRedirectConfig('/circles/my-community', 'networks', null)
    expect(cfg).not.toBeNull()
    expect(cfg?.route).toBe('/c/my-community/networks')
    expect(cfg?.requiresContextSwitch).toBe(true)
    expect(cfg?.contextIri).toBe('/circles/my-community')
  })

  it('does not require context switch when already on circle context', () => {
    const cfg = getRedirectConfig(
      '/circles/my-community',
      'networks',
      '/circles/my-community'
    )
    expect(cfg?.requiresContextSwitch).toBe(false)
    expect(cfg?.route).toBe(
      CommunitiesRoutes.Networks.replace(':slug', 'my-community')
    )
  })
})
