import type { Map as EngineMap } from 'maplibre-gl'
import { type RefObject, useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useColorModeValue } from '@/components/ui/color-mode'
import { env } from '@/config/env'
import {
  type ControlCorner,
  loadMapEngine,
  MapUnsupportedError,
} from '@/config/map/engine'
import { mapLocale } from '@/config/map/locale'
import { mapStyleUrl } from '@/config/map/style'
import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

export type { ControlCorner } from '@/config/map/engine'

export type MapCamera = { center: [number, number]; zoom: number }

/** France, seen whole: where a map with nothing to show yet starts. */
export const DEFAULT_CAMERA: MapCamera = { center: [2.35, 46.6], zoom: 5 }

type Options = {
  /** Where the map opens (default: France). */
  initialCamera?: MapCamera
  /** Corner of the zoom buttons, or false for none (default: bottom right). */
  navigationControl?: ControlCorner | false
  /** Corner of the fullscreen button, or false for none (default). */
  fullscreenControl?: ControlCorner | false
  /** Corner of the "find my location" button, or false for none (default). */
  geolocateControl?: ControlCorner | false
  /**
   * Corners of the engine's wordmark, when it has one (default: bottom left), and of the
   * attribution (default: bottom right). The terms of the engine and the licence of the map
   * data require them to stay visible: move them away from anything laid over the map (a
   * sheet over its bottom).
   */
  logoPosition?: ControlCorner
  attributionPosition?: ControlCorner
  /** Deepest zoom the user may reach (default: the engine's, 22). */
  maxZoom?: number
}

export type MapState = {
  /** Put it on the element the map fills (it must have a size). */
  containerRef: RefObject<HTMLDivElement | null>
  /** The map once its style is loaded (sources and layers may be added), null before. */
  map: EngineMap | null
  /**
   * False when there can be no map (the engine misses its account token, the browser has no
   * WebGL): show something else than an empty box.
   */
  available: boolean
  /** Duration of a camera move, 0 when the user asked for reduced motion (WCAG 2.3.3). */
  motion: (duration: number) => number
}

/**
 * A map in a React component, drawn by the configured engine (`config/map/engine.ts`) with
 * what every map of the app needs: the light or dark style of the theme
 * (`config/map/style.ts`), a canvas that follows the size of its container (`ResizeObserver`:
 * the container often settles after the map is created), no motion for reduced-motion users,
 * its own strings (buttons, map title) in the page's language, and a clean removal. A theme
 * change rebuilds the map on its new style where the previous one was looking: consumers add
 * their sources again when `map` changes.
 */
export const useMap = ({
  initialCamera = DEFAULT_CAMERA,
  navigationControl = 'bottom-right',
  fullscreenControl = false,
  geolocateControl = false,
  logoPosition = 'bottom-left',
  attributionPosition = 'bottom-right',
  maxZoom,
}: Options = {}): MapState => {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [map, setMap] = useState<EngineMap | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const configuredStyle = useColorModeValue(env.MAP_LIGHT_URL, env.MAP_DARK_URL)
  // Survives a rebuild (theme change): the new map opens where the previous one was.
  const cameraRef = useRef<MapCamera>(initialCamera)
  const { t, i18n } = useTranslation()
  // Read when the map is built; a change of language rebuilds it.
  const tRef = useRef(t)
  tRef.current = t
  const language = i18n.language

  useEffect(() => {
    const container = containerRef.current
    if (!container) {
      return
    }
    let alive = true
    let teardown: (() => void) | null = null

    void loadMapEngine().then((engine) => {
      if (!alive) {
        return
      }
      if (!engine.available) {
        setUnavailable(true)
        return
      }
      let instance: EngineMap
      try {
        instance = engine.createMap({
          container,
          style: mapStyleUrl(engine.provider, configuredStyle),
          center: cameraRef.current.center,
          zoom: cameraRef.current.zoom,
          maxZoom,
          fadeDuration: prefersReducedMotion() ? 0 : 300,
          locale: mapLocale(engine.localeKeys, tRef.current),
          logoPosition,
        })
      } catch (error) {
        if (error instanceof MapUnsupportedError) {
          setUnavailable(true)
          return
        }
        throw error
      }
      const { gl } = engine
      instance.addControl(new gl.AttributionControl(), attributionPosition)
      if (navigationControl) {
        instance.addControl(
          new gl.NavigationControl({ showCompass: false }),
          navigationControl
        )
      }
      if (fullscreenControl) {
        instance.addControl(new gl.FullscreenControl(), fullscreenControl)
      }
      if (geolocateControl) {
        instance.addControl(
          new gl.GeolocateControl({
            positionOptions: { enableHighAccuracy: true },
            trackUserLocation: true,
          }),
          geolocateControl
        )
      }

      const resizeObserver = new ResizeObserver(() => instance.resize())
      resizeObserver.observe(container)

      instance.on('load', () => {
        if (alive) {
          setMap(instance)
        }
      })

      teardown = () => {
        resizeObserver.disconnect()
        const center = instance.getCenter()
        cameraRef.current = {
          center: [center.lng, center.lat],
          zoom: instance.getZoom(),
        }
        try {
          instance.remove()
        } catch {
          // Already torn down with its container.
        }
      }
    })

    return () => {
      alive = false
      setMap(null)
      teardown?.()
    }
  }, [
    configuredStyle,
    language,
    navigationControl,
    fullscreenControl,
    geolocateControl,
    logoPosition,
    attributionPosition,
    maxZoom,
  ])

  const motion = useCallback(
    (duration: number) => (prefersReducedMotion() ? 0 : duration),
    []
  )

  return { containerRef, map, available: !unavailable, motion }
}
