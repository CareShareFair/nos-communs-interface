import { describe, expect, it } from 'vitest'

import type { CircleSeat } from '../circleSeats'
import { SEAT_ZOOM, seatsCamera } from '../useFitSeats'

const seat = (id: string, lng: number, lat: number): CircleSeat => ({
  id,
  slug: id,
  name: id,
  lng,
  lat,
  logoUrl: null,
})

describe('seatsCamera', () => {
  it('has nowhere to go without seats', () => {
    expect(seatsCamera([])).toBeNull()
  })

  it('centres on a lone seat, at the zoom of its streets', () => {
    expect(seatsCamera([seat('lvc', 4.84, 45.76)])).toEqual({
      center: [4.84, 45.76],
      zoom: SEAT_ZOOM,
    })
  })

  it('fits every seat of several', () => {
    expect(
      seatsCamera([
        seat('lvc', 4.84, 45.76),
        seat('getigne', -1.25, 47.07),
        seat('paris', 2.35, 48.86),
      ])
    ).toEqual({
      bounds: [
        [-1.25, 45.76],
        [4.84, 48.86],
      ],
    })
  })
})
