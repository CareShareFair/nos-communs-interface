import type { TFunction } from 'i18next'

/**
 * Translation key of each string an engine shows or reads out (its `defaultLocale`), by the
 * key the engine knows it by: without them a French page announces "Zoom in", "Map"…
 */
export type MapLocaleKeys = Readonly<Record<string, string>>

const SHARED_LOCALE_KEYS = {
  'AttributionControl.ToggleAttribution': 'layout.map.toggleAttribution',
  'FullscreenControl.Enter': 'layout.map.enterFullscreen',
  'FullscreenControl.Exit': 'layout.map.exitFullscreen',
  'GeolocateControl.FindMyLocation': 'layout.map.findMyLocation',
  'GeolocateControl.LocationNotAvailable': 'layout.map.locationNotAvailable',
  'Map.Title': 'layout.map.title',
  'NavigationControl.ResetBearing': 'layout.map.resetBearing',
  'NavigationControl.ZoomIn': 'layout.map.zoomIn',
  'NavigationControl.ZoomOut': 'layout.map.zoomOut',
} as const

/** maplibre-gl v6. */
export const MAPLIBRE_LOCALE_KEYS = {
  ...SHARED_LOCALE_KEYS,
  'CooperativeGesturesHandler.WindowsHelpText': 'layout.map.ctrlScroll',
  'CooperativeGesturesHandler.MacHelpText': 'layout.map.cmdScroll',
  'CooperativeGesturesHandler.MobileHelpText': 'layout.map.twoFingers',
  'Marker.Title': 'layout.map.marker',
  'Popup.Close': 'layout.map.closePopup',
} as const

/** mapbox-gl v3. */
export const MAPBOX_LOCALE_KEYS = {
  ...SHARED_LOCALE_KEYS,
  'LogoControl.Title': 'layout.map.logo',
  'ScrollZoomBlocker.CtrlMessage': 'layout.map.ctrlScroll',
  'ScrollZoomBlocker.CmdMessage': 'layout.map.cmdScroll',
  'TouchPanBlocker.Message': 'layout.map.twoFingers',
} as const

/** The `locale` option of a map, in the language of the page. */
export const mapLocale = (
  keys: MapLocaleKeys,
  t: TFunction
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(keys).map(([engineKey, key]) => [engineKey, t(key)])
  )
