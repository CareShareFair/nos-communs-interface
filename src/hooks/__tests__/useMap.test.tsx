import { render, screen, waitFor } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { MapUnsupportedError } from '@/config/map/engine'
import { DEFAULT_MAP_STYLES } from '@/config/map/style'

import { type ControlCorner, useMap } from '../useMap'

type Control = { kind: string; options?: unknown }

const engine = vi.hoisted(() => ({
  provider: 'maplibre' as 'maplibre' | 'mapbox',
  available: true,
  options: [] as Array<Record<string, unknown>>,
  controls: [] as Array<{ control: Control; position?: string }>,
  /** What building the next map throws (no WebGL), if anything. */
  failure: null as Error | null,
}))

vi.mock('@/config/map/engine', async (importOriginal) => {
  class FakeMap {
    addControl(control: Control, position?: string) {
      engine.controls.push({ control, position })
      return this
    }
    on(event: string, listener: () => void) {
      if (event === 'load') {
        listener()
      }
      return this
    }
    resize() {}
    getCenter() {
      return { lng: 2.35, lat: 46.6 }
    }
    getZoom() {
      return 5
    }
    remove() {}
  }

  const control = (kind: string) =>
    class {
      kind = kind
      constructor(public options?: unknown) {}
    }

  return {
    ...(await importOriginal<typeof import('@/config/map/engine')>()),
    loadMapEngine: () =>
      Promise.resolve({
        provider: engine.provider,
        available: engine.available,
        localeKeys: { 'NavigationControl.ZoomIn': 'layout.map.zoomIn' },
        gl: {
          NavigationControl: control('navigation'),
          AttributionControl: control('attribution'),
          FullscreenControl: control('fullscreen'),
          GeolocateControl: control('geolocate'),
        },
        createMap: (options: Record<string, unknown>) => {
          if (engine.failure) {
            throw engine.failure
          }
          engine.options.push(options)

          return new FakeMap()
        },
      }),
  }
})

const env = vi.hoisted(() => ({
  MAP_LIGHT_URL: undefined as string | undefined,
  MAP_DARK_URL: undefined as string | undefined,
}))

vi.mock('@/config/env', () => ({ env }))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => `fr:${key}`,
    i18n: { language: 'fr' },
  }),
}))

vi.mock('@/components/ui/color-mode', () => ({
  useColorModeValue: (light: unknown) => light,
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  })
  globalThis.ResizeObserver = class {
    observe() {}
    disconnect() {}
    unobserve() {}
  }
})

beforeEach(() => {
  engine.provider = 'maplibre'
  engine.available = true
  engine.options.length = 0
  engine.controls.length = 0
  engine.failure = null
  env.MAP_LIGHT_URL = 'https://tiles.test/light.json'
})

type HookOptions = Parameters<typeof useMap>[0]

const TestMap = (options: HookOptions) => {
  const { containerRef, map, available } = useMap(options)

  return available ? (
    <div ref={containerRef}>{map ? 'map ready' : 'loading'}</div>
  ) : (
    <p>no map</p>
  )
}

/** Renders a map and waits for its engine: the map is built once it is loaded. */
const renderMap = async (options: HookOptions = {}) => {
  render(<TestMap {...options} />)
  await screen.findByText('map ready')
}

const positionOf = (kind: string) =>
  engine.controls.find(({ control }) => control.kind === kind)?.position

describe('useMap', () => {
  it('builds the map with the configured engine and style', async () => {
    await renderMap()

    expect(engine.options[0]).toMatchObject({
      style: 'https://tiles.test/light.json',
    })
  })

  it('gives each engine its own style when none is configured', async () => {
    env.MAP_LIGHT_URL = undefined
    engine.provider = 'mapbox'
    await renderMap()

    expect(engine.options[0]).toMatchObject({
      style: DEFAULT_MAP_STYLES.mapbox,
    })
  })

  it('leaves out a Mapbox style another engine cannot load', async () => {
    env.MAP_LIGHT_URL = 'mapbox://styles/mapbox/streets-v12'
    await renderMap()

    expect(engine.options[0]).toMatchObject({
      style: DEFAULT_MAP_STYLES.maplibre,
    })
  })

  it('says there is no map when the engine cannot draw as configured', async () => {
    engine.available = false
    render(<TestMap />)

    expect(await screen.findByText('no map')).toBeInTheDocument()
    expect(engine.options).toHaveLength(0)
  })

  it('says there is no map where the browser cannot draw one', async () => {
    engine.failure = new MapUnsupportedError(new Error('no WebGL'))
    render(<TestMap />)

    expect(await screen.findByText('no map')).toBeInTheDocument()
  })

  it('keeps the wordmark and the attribution at the bottom by default', async () => {
    await renderMap()

    expect(engine.options[0]).toMatchObject({ logoPosition: 'bottom-left' })
    expect(positionOf('attribution')).toBe('bottom-right')
    expect(positionOf('navigation')).toBe('bottom-right')
  })

  it('moves the wordmark and the attribution where nothing covers the map', async () => {
    const top: ControlCorner = 'top-left'
    await renderMap({
      navigationControl: 'top-right',
      logoPosition: top,
      attributionPosition: top,
    })

    expect(engine.options[0]).toMatchObject({ logoPosition: 'top-left' })
    expect(positionOf('attribution')).toBe('top-left')
    expect(positionOf('navigation')).toBe('top-right')
  })

  it('speaks the language of the page, under the keys of the engine', async () => {
    await renderMap()

    expect(engine.options[0].locale).toEqual({
      'NavigationControl.ZoomIn': 'fr:layout.map.zoomIn',
    })
  })

  it('adds the fullscreen and location buttons only when asked', async () => {
    await renderMap()
    expect(positionOf('fullscreen')).toBeUndefined()
    expect(positionOf('geolocate')).toBeUndefined()

    render(
      <TestMap fullscreenControl="top-right" geolocateControl="bottom-left" />
    )
    await waitFor(() => expect(positionOf('fullscreen')).toBe('top-right'))
    expect(positionOf('geolocate')).toBe('bottom-left')
  })

  it('stops zooming in where its caller wants', async () => {
    await renderMap({ maxZoom: 17 })

    expect(engine.options[0]).toMatchObject({ maxZoom: 17 })
  })
})
