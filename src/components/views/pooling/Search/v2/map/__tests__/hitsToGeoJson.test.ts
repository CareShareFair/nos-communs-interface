import { describe, expect, it } from 'vitest'

import {
  featuresBounds,
  hitsToGeoJson,
  type MapHit,
  type MapPinLabels,
  parsePositions,
  resultSetKey,
  truncateName,
} from '../hitsToGeoJson'

const labels: MapPinLabels = {
  available: (count) => `${count} disponibles`,
  unitsHere: (count) => `${count} ici`,
  acrossPlaces: (coverage) => `${coverage} (tous lieux confondus)`,
  placeOf: (index, total) => `Lieu ${index} sur ${total}`,
  placeName: (name, index, total, details) =>
    `${name} — lieu de retrait ${index} sur ${total}${details ? ` : ${details}` : ''}`,
}

const hit = (overrides: Partial<MapHit> = {}): MapHit => ({
  slug: 'chaise-pliante',
  name: 'Chaise pliante bois',
  positionsJson: JSON.stringify([{ lat: 45.77, lon: 4.83 }]),
  available: 24,
  priceLabel: 'Gratuit',
  relation: 'none',
  ...overrides,
})

describe('parsePositions', () => {
  it('reads the positions of a hit', () => {
    expect(parsePositions('[{"lat":45.7,"lon":4.8}]')).toEqual([
      { lat: 45.7, lon: 4.8 },
    ])
  })

  it('reads a missing, malformed or out-of-range value as no position', () => {
    expect(parsePositions(null)).toEqual([])
    expect(parsePositions('')).toEqual([])
    expect(parsePositions('not json')).toEqual([])
    expect(parsePositions('{"lat":1,"lon":2}')).toEqual([])
    expect(
      parsePositions(
        '[{"lat":"45","lon":4},{"lat":91,"lon":0},{"lat":0,"lon":181},null,{"lat":1,"lon":2}]'
      )
    ).toEqual([{ lat: 1, lon: 2 }])
  })
})

describe('truncateName', () => {
  it('keeps a short name whole, its spaces tidied', () => {
    expect(truncateName('Barnum 3x3m')).toBe('Barnum 3x3m')
    expect(truncateName('  Barnum   3x3m ')).toBe('Barnum 3x3m')
    expect(truncateName('Lot de 50 chaises!')).toBe('Lot de 50 chaises!')
    expect(truncateName('Remorque vélo car')).toBe('Remorque vélo car')
  })

  it('cuts a long name at a late word boundary, with an ellipsis', () => {
    expect(truncateName('Lot de 50 chaises pliantes')).toBe(
      'Lot de 50 chaises…'
    )
    expect(truncateName('Remorque vélo cargo biplace')).toBe('Remorque vélo…')
    expect(truncateName('Vidéoprojecteur Epson EB-X49')).toBe(
      'Vidéoprojecteur…'
    )
  })

  it('cuts mid-word when the only boundary comes early, and counts characters, not bytes', () => {
    expect(truncateName('Un échafaudage-roulant-alu')).toBe(
      'Un échafaudage-ro…'
    )
    expect(truncateName('Échafaudage roulant', 8)).toBe('Échafau…')
  })
})

describe('hitsToGeoJson', () => {
  it('pins a material kept in one place with its name, its picture and its price', () => {
    const { features } = hitsToGeoJson(
      [hit({ picture: 'https://cdn.test/chaise.jpg' })],
      labels
    )

    expect(features).toHaveLength(1)
    expect(features[0].geometry.coordinates).toEqual([4.83, 45.77])
    expect(features[0].properties).toEqual({
      id: 'chaise-pliante:0',
      slug: 'chaise-pliante',
      shortName: 'Chaise pliante…',
      picture: 'https://cdn.test/chaise.jpg',
      detail: 'Gratuit',
      ariaLabel: 'Chaise pliante bois, 24 disponibles, Gratuit',
      relation: 'none',
      coverage: 'none',
      rank: 1,
    })
  })

  it('cuts a long name short on the pin, whole in its name', () => {
    const { features } = hitsToGeoJson(
      [hit({ name: 'Lot de 50 chaises pliantes', picture: '' })],
      labels
    )

    expect(features[0].properties.shortName).toBe('Lot de 50 chaises…')
    expect(features[0].properties.picture).toBe(null)
    expect(features[0].properties.ariaLabel).toBe(
      'Lot de 50 chaises pliantes, 24 disponibles, Gratuit'
    )
  })

  it('tells the availability at the searched dates instead of the units', () => {
    const coverage = (
      status: 'covers' | 'partial' | 'unavailable' | 'unknown',
      short: string | null,
      label: string
    ) => hit({ coverage: { status, short, label } })
    const { features } = hitsToGeoJson(
      [
        coverage('partial', '16/40', '16 dispo sur 40'),
        coverage('unavailable', '0', 'Indisponible'),
        coverage('unknown', null, 'Disponibilité inconnue'),
      ],
      labels
    )

    expect(
      features.map(({ properties }) => [
        properties.detail,
        properties.ariaLabel,
        properties.coverage,
      ])
    ).toEqual([
      [
        '16/40 · Gratuit',
        'Chaise pliante bois, 16 dispo sur 40, Gratuit',
        'partial',
      ],
      [
        '0 · Gratuit',
        'Chaise pliante bois, Indisponible, Gratuit',
        'unavailable',
      ],
      [
        'Gratuit',
        'Chaise pliante bois, Disponibilité inconnue, Gratuit',
        'unknown',
      ],
    ])
  })

  it('makes one pin of several units at the same place', () => {
    const here = { lat: 45.77, lon: 4.83 }
    const { features } = hitsToGeoJson(
      [
        hit({
          positionsJson: JSON.stringify([here, here, here]),
          available: 3,
        }),
      ],
      labels
    )

    expect(features).toHaveLength(1)
    expect(features[0].properties.detail).toBe('Gratuit')
    expect(features[0].properties.ariaLabel).toBe(
      'Chaise pliante bois, 3 disponibles, Gratuit'
    )
  })

  const spread = (overrides: Partial<MapHit> = {}) =>
    hit({
      slug: 'chaise-pliante',
      name: 'Chaise pliante',
      positionsJson: JSON.stringify([
        ...Array(10).fill({ lat: 47.07, lon: -1.25 }),
        ...Array(20).fill({ lat: 47.08, lon: -1.24 }),
      ]),
      available: 30,
      ...overrides,
    })

  it('pins each place of a spread material with its units there, not its whole stock', () => {
    const { features } = hitsToGeoJson([spread()], labels)

    expect(
      features.map(({ properties }) => [
        properties.id,
        properties.shortName,
        properties.detail,
        properties.ariaLabel,
      ])
    ).toEqual([
      [
        'chaise-pliante:0',
        'Chaise pliante',
        '10 ici · Gratuit',
        'Chaise pliante — lieu de retrait 1 sur 2 : 10 disponibles, Gratuit',
      ],
      [
        'chaise-pliante:1',
        'Chaise pliante',
        '20 ici · Gratuit',
        'Chaise pliante — lieu de retrait 2 sur 2 : 20 disponibles, Gratuit',
      ],
    ])
  })

  it('names the address (else the town) of each place of a spread material when its points give it', () => {
    const { features } = hitsToGeoJson(
      [
        spread({
          positionsJson: JSON.stringify([
            ...Array(10).fill({
              lat: 47.07,
              lon: -1.25,
              address: '6 rue des Mimosas',
              city: 'Gétigné',
            }),
            ...Array(20).fill({ lat: 47.08, lon: -1.24, city: 'Gétigné' }),
          ]),
        }),
      ],
      labels
    )

    expect(features.map(({ properties }) => properties.ariaLabel)).toEqual([
      'Chaise pliante — lieu de retrait 1 sur 2 : 6 rue des Mimosas, 10 disponibles, Gratuit',
      'Chaise pliante — lieu de retrait 2 sur 2 : Gétigné, 20 disponibles, Gratuit',
    ])
    expect(features[0].properties.detail).toBe('10 ici · Gratuit')
  })

  it('keeps the units there on a spread pin at the searched dates, never beside the availability of the whole material', () => {
    const { features } = hitsToGeoJson(
      [
        spread({
          positionsJson: JSON.stringify([
            ...Array(10).fill({
              lat: 47.07,
              lon: -1.25,
              address: '6 rue des Mimosas',
              city: 'Gétigné',
            }),
            ...Array(20).fill({ lat: 47.08, lon: -1.24 }),
          ]),
          coverage: {
            status: 'partial',
            short: '16/30',
            label: '16 dispo sur 30',
          },
        }),
      ],
      labels
    )

    expect(features[0].properties.detail).toBe('10 ici · Gratuit')
    expect(features[0].properties.coverage).toBe('partial')
    expect(features.map(({ properties }) => properties.ariaLabel)).toEqual([
      'Chaise pliante — lieu de retrait 1 sur 2 : 6 rue des Mimosas, 10 disponibles, Gratuit, 16 dispo sur 30 (tous lieux confondus)',
      'Chaise pliante — lieu de retrait 2 sur 2 : 20 disponibles, Gratuit, 16 dispo sur 30 (tous lieux confondus)',
    ])
  })

  it('qualifies the availability at the dates of a spread material whose units are not counted', () => {
    const { features } = hitsToGeoJson(
      [
        spread({
          available: 32,
          coverage: { status: 'covers', short: '30', label: '30 dispo' },
        }),
      ],
      labels
    )

    expect(features[0].properties.detail).toBe('Lieu 1 sur 2 · Gratuit')
    expect(features[0].properties.ariaLabel).toBe(
      'Chaise pliante — lieu de retrait 1 sur 2 : Gratuit, 30 dispo (tous lieux confondus)'
    )
  })

  it('numbers the places of a spread material when its points do not count its units', () => {
    // Some units without a position (or no count at all, the Postgres fallback).
    const { features } = hitsToGeoJson(
      [
        spread({ available: 32 }),
        spread({ slug: 'b', available: 0, priceLabel: null }),
      ],
      labels
    )

    expect(
      features.map(({ properties }) => [
        properties.detail,
        properties.ariaLabel,
      ])
    ).toEqual([
      [
        'Lieu 1 sur 2 · Gratuit',
        'Chaise pliante — lieu de retrait 1 sur 2 : Gratuit',
      ],
      [
        'Lieu 2 sur 2 · Gratuit',
        'Chaise pliante — lieu de retrait 2 sur 2 : Gratuit',
      ],
      ['Lieu 1 sur 2', 'Chaise pliante — lieu de retrait 1 sur 2'],
      ['Lieu 2 sur 2', 'Chaise pliante — lieu de retrait 2 sur 2'],
    ])
  })

  it('keeps the relation and the rank of each result', () => {
    const { features } = hitsToGeoJson(
      [hit(), hit({ slug: 'mine', relation: 'own' })],
      labels
    )

    expect(
      features.map(({ properties }) => [properties.relation, properties.rank])
    ).toEqual([
      ['none', 1],
      ['own', 2],
    ])
  })

  it('ranks the results across pages, like their rows', () => {
    const { features } = hitsToGeoJson(
      [hit(), hit({ slug: 'second' })],
      labels,
      25
    )

    expect(features.map(({ properties }) => properties.rank)).toEqual([25, 26])
  })

  it('says what it knows when quantity or price is missing', () => {
    const { features } = hitsToGeoJson(
      [
        hit({ slug: 'a', available: 0 }),
        hit({ slug: 'b', priceLabel: null }),
        hit({ slug: 'c', available: 0, priceLabel: null }),
        hit({ slug: 'd', available: 1 }),
      ],
      labels
    )

    expect(features.map((feature) => feature.properties.detail)).toEqual([
      'Gratuit',
      null,
      null,
      'Gratuit',
    ])
    expect(features[1].properties.ariaLabel).toBe(
      'Chaise pliante bois, 24 disponibles'
    )
    expect(features[2].properties.ariaLabel).toBe('Chaise pliante bois')
    // A single unit goes unsaid.
    expect(features[3].properties.ariaLabel).toBe(
      'Chaise pliante bois, Gratuit'
    )
  })

  it('leaves out the results without a position (they stay in the list)', () => {
    const { features } = hitsToGeoJson(
      [hit({ positionsJson: null }), hit({ slug: 'b', positionsJson: '[]' })],
      labels
    )

    expect(features).toEqual([])
  })
})

describe('featuresBounds', () => {
  it('boxes every pin', () => {
    const collection = hitsToGeoJson(
      [
        hit({ slug: 'a', positionsJson: '[{"lat":45.7,"lon":4.9}]' }),
        hit({ slug: 'b', positionsJson: '[{"lat":45.8,"lon":4.8}]' }),
      ],
      labels
    )

    expect(featuresBounds(collection)).toEqual([4.8, 45.7, 4.9, 45.8])
  })

  it('is null without a pin', () => {
    expect(featuresBounds({ type: 'FeatureCollection', features: [] })).toBe(
      null
    )
  })
})

describe('resultSetKey', () => {
  it('changes with the pins, not with their labels', () => {
    const before = hitsToGeoJson([hit()], labels)
    const relabelled = hitsToGeoJson([hit({ priceLabel: '1 €' })], labels)
    const other = hitsToGeoJson([hit({ slug: 'other' })], labels)

    expect(resultSetKey(relabelled)).toBe(resultSetKey(before))
    expect(resultSetKey(other)).not.toBe(resultSetKey(before))
  })

  it('does not change when the same pins are reordered', () => {
    const pins = [hit(), hit({ slug: 'other' })]
    const ordered = hitsToGeoJson(pins, labels)
    const reordered = hitsToGeoJson([...pins].reverse(), labels)

    expect(resultSetKey(reordered)).toBe(resultSetKey(ordered))
  })
})
