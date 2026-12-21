import { describe, expect, it } from 'vitest'

import { DEFAULT_MAP_STYLES, mapStyleUrl } from '../style'

describe('mapStyleUrl', () => {
  it('keeps the configured style', () => {
    expect(
      mapStyleUrl('maplibre', ' https://tiles.example.org/style.json ')
    ).toBe('https://tiles.example.org/style.json')
    expect(mapStyleUrl('mapbox', 'mapbox://styles/acme/custom')).toBe(
      'mapbox://styles/acme/custom'
    )
  })

  it.each([undefined, '', '  '])('defaults when none is set (%j)', (url) => {
    expect(mapStyleUrl('maplibre', url)).toBe(DEFAULT_MAP_STYLES.maplibre)
    expect(mapStyleUrl('mapbox', url)).toBe(DEFAULT_MAP_STYLES.mapbox)
  })

  it('defaults for a Mapbox style on an engine that cannot load one', () => {
    expect(mapStyleUrl('maplibre', 'mapbox://styles/mapbox/streets-v12')).toBe(
      DEFAULT_MAP_STYLES.maplibre
    )
  })
})
