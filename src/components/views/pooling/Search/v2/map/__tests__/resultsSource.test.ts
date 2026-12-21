import { describe, expect, it } from 'vitest'

import { RESULTS_CLAIM_LAYER, resultsClaimLayer } from '../resultsSource'

describe('resultsClaimLayer', () => {
  it('claims the room of the pins and groups of the results, always placed, never drawn', () => {
    const layer = resultsClaimLayer('search-results', ['DIN Pro Medium'])

    expect(layer).toMatchObject({
      id: RESULTS_CLAIM_LAYER,
      type: 'symbol',
      source: 'search-results',
      layout: {
        'text-allow-overlap': true,
        'text-ignore-placement': false,
      },
      paint: { 'text-opacity': 0 },
    })
    // The text follows the pin: a group's count, the short name on a pin's card.
    expect(layer.layout?.['text-field']).toEqual([
      'case',
      ['has', 'point_count'],
      ['to-string', ['get', 'point_count']],
      ['get', 'shortName'],
    ])
  })
})
