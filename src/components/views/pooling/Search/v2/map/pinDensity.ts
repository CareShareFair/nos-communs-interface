import type { Map as MapLibreMap } from 'maplibre-gl'

/**
 * How much of a pin shows at the current zoom. Pure, but for `watchPinDensity`, which writes
 * the answer on the map's container for the stylesheet (`pinStyles.ts`): no React render on a
 * zoom, like the pointing (`pointedMarkers.ts`).
 */

/**
 * From this zoom (a city and its suburbs: ~75 m per pixel at the latitude of France) a pin is
 * a card with the name and the price of its material. Zoomed out further (a region, the
 * country), cards of results a few kilometres apart would pile up: a pin folds to its
 * thumbnail, no wider than the radius that groups pins, and unfolds while pointed at or
 * selected.
 */
export const PIN_CARD_MIN_ZOOM = 11

/** The `data-pins` attribute of the map's container. */
export const PIN_DENSITY_ATTRIBUTE = 'pins'

export type PinDensity = 'cards' | 'compact'

export const pinDensityAt = (zoom: number): PinDensity =>
  zoom >= PIN_CARD_MIN_ZOOM ? 'cards' : 'compact'

/**
 * Keeps `data-pins` of the map's container at the density of its zoom, from now until the
 * returned function is called. `zoom` fires on each frame of a zoom: the attribute is written
 * only when the density changes, as every pin's style depends on it.
 */
export const watchPinDensity = (
  map: Pick<MapLibreMap, 'getZoom' | 'getContainer' | 'on' | 'off'>
): (() => void) => {
  const sync = () => {
    const container = map.getContainer()
    const density = pinDensityAt(map.getZoom())
    if (container.dataset[PIN_DENSITY_ATTRIBUTE] !== density) {
      container.dataset[PIN_DENSITY_ATTRIBUTE] = density
    }
  }
  sync()
  map.on('zoom', sync)

  return () => {
    map.off('zoom', sync)
    delete map.getContainer().dataset[PIN_DENSITY_ATTRIBUTE]
  }
}
