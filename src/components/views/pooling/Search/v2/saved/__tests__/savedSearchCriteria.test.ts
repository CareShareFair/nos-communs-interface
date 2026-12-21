import { describe, expect, it } from 'vitest'

import { parseUrl } from '../../__tests__/parseUrl'
import { toSearchMaterialsVariables } from '../../searchArgs'
import {
  alertContextIri,
  circleSlugFromIri,
  criteriaFromState,
  criteriaToJson,
  criteriaToSearchPatch,
  parseCriteriaJson,
  savedSearchPath,
} from '../savedSearchCriteria'

describe('criteriaFromState', () => {
  it('keeps only the criteria keys, canonised the way the API stores them', () => {
    const state = parseUrl(
      '/pooling?q=%20%20chaises%20%20pliantes%20&for=lvc&in=c:qcr,all,c:lvc,c:qcr&cat=sono,mobilier&from=2026-06-14&to=2026-06-15&qty=40&radius=12&around=Lyon&free=1&budget=3&nodeposit=1&photos=1&mine=1&comanaged=1&new=1&sort=price&view=list&page=3&preview=abc&bbox=1,2,3,4'
    )

    expect(criteriaFromState(state)).toEqual({
      q: 'chaises pliantes',
      in: ['c:lvc', 'c:qcr'],
      cat: ['mobilier', 'sono'],
      from: '2026-06-14',
      to: '2026-06-15',
      qty: 40,
      radius: 12,
      around: 'Lyon',
      free: true,
      budget: 3,
      nodeposit: true,
      photos: true,
    })
  })

  it('leaves defaults out: an empty search is an empty object', () => {
    expect(criteriaFromState(parseUrl('/pooling'))).toEqual({})
    expect(criteriaFromState(parseUrl('/pooling?in=all&qty=1'))).toEqual({})
  })

  it('drops a quantity of one, a radius over 100 km and a period that ends before it starts', () => {
    const state = parseUrl(
      '/pooling?qty=1&radius=250&from=2026-06-15&to=2026-06-14'
    )

    expect(criteriaFromState(state)).toEqual({})
  })
})

describe('criteriaToJson / parseCriteriaJson', () => {
  it('writes the keys in the API order', () => {
    const json = criteriaToJson({
      photos: true,
      cat: ['mobilier'],
      q: 'chaises',
    })

    expect(json).toBe('{"q":"chaises","cat":["mobilier"],"photos":true}')
  })

  it('writes an empty object for no criteria', () => {
    expect(criteriaToJson({})).toBe('{}')
  })

  it('reads what the API stores and ignores what it does not know', () => {
    expect(
      parseCriteriaJson(
        '{"q":"chaises","in":["c:lvc"],"cat":["mobilier"],"qty":40,"free":true,"legacy":1}'
      )
    ).toEqual({
      q: 'chaises',
      in: ['c:lvc'],
      cat: ['mobilier'],
      qty: 40,
      free: true,
    })
  })

  it.each(['', 'not json', '[]', '"text"', null, undefined])(
    'gives no criteria for %j',
    (json) => {
      expect(parseCriteriaJson(json)).toEqual({})
    }
  )
})

describe('criteriaToSearchPatch', () => {
  it('round-trips with the URL state', () => {
    const state = parseUrl(
      '/pooling?q=chaises&in=c:lvc&cat=mobilier&from=2026-06-14&to=2026-06-15&qty=40&radius=12&around=Lyon&free=1&budget=3&nodeposit=1&photos=1'
    )
    const criteria = criteriaFromState(state)

    const reopened = parseUrl(
      savedSearchPath({ criteriaJson: criteriaToJson(criteria) })
    )

    expect(criteriaFromState(reopened)).toEqual(criteria)
    expect(criteriaToSearchPatch(criteria)).toMatchObject({
      q: 'chaises',
      in: ['c:lvc'],
      cat: ['mobilier'],
      qty: 40,
      free: true,
    })
  })
})

describe('alert context', () => {
  const administered = [{ slug: 'lvc', name: 'La Vie Commune' }]

  it('saves the alert for the community in context when I administer it', () => {
    expect(alertContextIri('/circles/lvc', administered)).toBe('/circles/lvc')
  })

  it('saves it for myself in any other context', () => {
    expect(alertContextIri(null, administered)).toBeNull()
    expect(alertContextIri('/users/abc', administered)).toBeNull()
    expect(alertContextIri('/networks/lvc', administered)).toBeNull()
    expect(alertContextIri('/circles/qcr', administered)).toBeNull()
  })

  it('reads the circle slug back from the IRI, and nothing from anything else', () => {
    expect(circleSlugFromIri('/circles/lvc')).toBe('lvc')
    expect(circleSlugFromIri(null)).toBeNull()
    expect(circleSlugFromIri('/users/abc')).toBeNull()
  })
})

describe('savedSearchPath', () => {
  it('builds the search page URL of a saved search', () => {
    expect(
      savedSearchPath({
        criteriaJson:
          '{"q":"chaises","cat":["chaises","mobilier"],"photos":true}',
        contextIri: '/circles/lvc',
      })
    ).toBe('/pooling?q=chaises&cat=chaises,mobilier&photos=1')
  })

  it('carries no "for whom": the search runs in the global context (COM-269)', () => {
    expect(savedSearchPath({ criteriaJson: '{}' })).toBe('/pooling')
  })

  it('reads the same as the searchUrlQuery the API builds', () => {
    const path = savedSearchPath({
      criteriaJson:
        '{"q":"chaises","cat":["chaises","mobilier"],"photos":true}',
      contextIri: null,
    })

    // Same criteria; the API's `for`, dropped by the page, is all that differs.
    expect(parseUrl(path)).toEqual({
      ...parseUrl('/pooling?q=chaises&for=me&cat=chaises%2Cmobilier&photos=1'),
      for: null,
    })
  })

  it('highlights the notified material, newest first so that it is on page 1', () => {
    expect(
      savedSearchPath(
        { criteriaJson: '{"q":"chaises"}' },
        { highlight: 'chaise-pliante' }
      )
    ).toBe('/pooling?q=chaises&sort=newest&highlight=chaise-pliante')
  })

  it('asks page 1 for the newest materials, where the notified one is, whatever the relevance ranks first', () => {
    // "All the new materials" matches the most: by relevance, the material just published
    // would be anywhere in the result set, often past the first page.
    const state = parseUrl(
      savedSearchPath({ criteriaJson: '{}' }, { highlight: 'chaise-pliante' })
    )

    expect(state.highlight).toBe('chaise-pliante')
    const variables = toSearchMaterialsVariables(state, new Set())
    expect(variables.sort).toBe('newest')
    expect(variables.after).toBeUndefined()
  })

  it('keeps the default sort when nothing is put forward', () => {
    expect(savedSearchPath({ criteriaJson: '{"q":"chaises"}' })).toBe(
      '/pooling?q=chaises'
    )
  })
})
