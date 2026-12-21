import { describe, expect, it, vi } from 'vitest'

import { geocoderProvider, mapProvider } from '../provider'

vi.mock('@/config/env', () => ({ env: {} }))

describe('mapProvider', () => {
  it('is MapLibre unless another known engine is asked for', () => {
    expect(mapProvider(undefined)).toBe('maplibre')
    expect(mapProvider('')).toBe('maplibre')
    expect(mapProvider('unknown')).toBe('maplibre')
    expect(mapProvider(' Mapbox ')).toBe('mapbox')
  })
})

describe('geocoderProvider', () => {
  it('goes with the engine by default', () => {
    expect(geocoderProvider(undefined, 'maplibre')).toBe('photon')
    expect(geocoderProvider(undefined, 'mapbox')).toBe('mapbox')
  })

  it('is the one asked for, whatever the engine', () => {
    expect(geocoderProvider('photon', 'mapbox')).toBe('photon')
    expect(geocoderProvider('mapbox', 'maplibre')).toBe('mapbox')
  })
})
