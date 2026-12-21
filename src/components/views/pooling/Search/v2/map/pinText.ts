import type { MapHit, MapPinLabels, ResultPinProperties } from './hitsToGeoJson'

/**
 * The text of a result's pin (`hitsToGeoJson.ts`): the detail under its name and its
 * accessible name, for a material kept in one place or one place of a material spread over
 * several. Pure, the labels given ready-made.
 */

const join = (parts: Array<string | null | false>, separator: string) =>
  parts.filter(Boolean).join(separator)

type PinText = Pick<ResultPinProperties, 'detail' | 'ariaLabel'>

/**
 * A material kept in one place: its price, led with dates by what is free then; its name says
 * its units from two.
 */
export const singlePlaceText = (hit: MapHit, labels: MapPinLabels): PinText => {
  const coverage = hit.coverage ?? null

  return {
    detail: join([coverage?.short ?? null, hit.priceLabel], ' · ') || null,
    ariaLabel: join(
      [
        hit.name,
        // A single unit goes unsaid, as on its row (COM-284).
        coverage
          ? coverage.label
          : hit.available > 1 && labels.available(hit.available),
        hit.priceLabel,
      ],
      ', '
    ),
  }
}

/**
 * One place of a material spread over several: its units there ("10 here · Free"), never the
 * material's whole stock — two pins each saying "30" read as a duplicate. When the points do
 * not count the units (`unitsArePlaced`), the place is numbered instead ("Place 1 of 2").
 * Its name says which place it is — numbered, then its address or town when the points give
 * one — and its units there ("10 available"). With dates, the availability is the material's,
 * over all its places: said last and qualified as such (`acrossPlaces`), never beside the units
 * of this place as if they were its own ("10 here, 30 available").
 */
export const spreadPlaceText = (
  hit: MapHit,
  labels: MapPinLabels,
  place: {
    index: number
    total: number
    units: number | null
    label: string | null
  }
): PinText => {
  const coverage = hit.coverage ?? null
  const { index, total, units, label } = place
  const counted = units !== null

  return {
    detail: join(
      [
        counted ? labels.unitsHere(units) : labels.placeOf(index, total),
        hit.priceLabel,
      ],
      ' · '
    ),
    ariaLabel: labels.placeName(
      hit.name,
      index,
      total,
      join(
        [
          label,
          counted && labels.available(units),
          hit.priceLabel,
          coverage && labels.acrossPlaces(coverage.label),
        ],
        ', '
      )
    ),
  }
}
