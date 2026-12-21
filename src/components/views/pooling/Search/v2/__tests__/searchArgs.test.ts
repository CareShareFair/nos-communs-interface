import { describe, expect, it } from 'vitest'

import {
  appliedSearchKeys,
  memberCircleSlugs,
  pageCursor,
  publishedSinceDay,
  SEARCH_PAGE_SIZE,
  toSearchFacetsVariables,
  toSearchMaterialsVariables,
  whereCircleSlugs,
  whereNetworkSlugs,
} from '../searchArgs'
import { parseUrl } from './parseUrl'

const MY_CIRCLES = new Set(['lvc', 'qcr'])

const variablesOf = (
  url: string,
  myCircles: ReadonlySet<string> = MY_CIRCLES
) => toSearchMaterialsVariables(parseUrl(url), myCircles)

describe('toSearchMaterialsVariables', () => {
  it('sends an empty query and the page size for the empty search', () => {
    expect(variablesOf('/pooling')).toEqual({
      searchTerms: '',
      first: SEARCH_PAGE_SIZE,
    })
  })

  it('shows my own materials by default, hides them with hidemine=1', () => {
    expect(variablesOf('/pooling')).not.toHaveProperty('excludeMine')
    expect(variablesOf('/pooling?hidemine=1').excludeMine).toBe(true)
  })

  it('narrows on who a material is lent to only acting for a community', () => {
    const url = '/pooling?forcommunities=1&formembers=1'
    const forACommunity = toSearchMaterialsVariables(parseUrl(url), new Set(), {
      actsForACommunity: true,
    })
    expect(forACommunity.lentToCommunities).toBe(true)
    expect(forACommunity.lentToMembers).toBe(true)

    const forMyself = variablesOf(url)
    expect(forMyself).not.toHaveProperty('lentToCommunities')
    expect(forMyself).not.toHaveProperty('lentToMembers')
  })

  it('maps the price, relation and other criteria', () => {
    expect(
      toSearchMaterialsVariables(
        parseUrl(
          '/pooling?free=1&budget=15&nodeposit=1&photos=1&new=1&comanaged=1'
        ),
        MY_CIRCLES,
        { now: new Date('2026-10-19T08:30:00Z') }
      )
    ).toEqual({
      searchTerms: '',
      first: SEARCH_PAGE_SIZE,
      freeOnly: true,
      maxDailyCents: 1500,
      withoutDeposit: true,
      withPhotos: true,
      publishedSince: '2026-09-19',
      coManagedOnly: true,
    })
  })

  it('sends a zero budget (free only) as 0 cents', () => {
    expect(variablesOf('/pooling?budget=0').maxDailyCents).toBe(0)
  })

  it('sends the sort unless it is the relevance default', () => {
    expect(variablesOf('/pooling')).not.toHaveProperty('sort')
    expect(variablesOf('/pooling?sort=relevance')).not.toHaveProperty('sort')
    expect(variablesOf('/pooling?sort=price').sort).toBe('price')
    expect(variablesOf('/pooling?sort=stock').sort).toBe('stock')
  })

  it('trims the query', () => {
    expect(variablesOf('/pooling?q=%20barnum%20').searchTerms).toBe('barnum')
  })

  it('maps categories to categoryIds (slugs are accepted by the API)', () => {
    expect(
      variablesOf('/pooling?cat=mobilier,sono,mobilier').categoryIds
    ).toEqual(['mobilier', 'sono'])
  })

  it('maps the circles of "where" to circleSlugs and its networks to networkIds', () => {
    const variables = variablesOf('/pooling?in=c:lvc,n:grand-lyon,c:qcr')

    expect(variables.circleSlugs).toEqual(['lvc', 'qcr'])
    expect(variables.networkIds).toEqual(['/networks/grand-lyon'])
  })

  it('sends no networkIds for all my access', () => {
    expect(variablesOf('/pooling?in=all')).not.toHaveProperty('networkIds')
  })

  it('keeps every search inside the network of a dedicated space', () => {
    const locked = (url: string) =>
      toSearchMaterialsVariables(parseUrl(url), MY_CIRCLES, {
        lockedNetworkSlug: 'isolated',
      })

    expect(locked('/pooling').networkIds).toEqual(['/networks/isolated'])
    expect(locked('/pooling?in=n:other,c:lvc')).toMatchObject({
      networkIds: ['/networks/isolated'],
      circleSlugs: ['lvc'],
    })
  })

  it('drops the circles I am not an active member of', () => {
    expect(variablesOf('/pooling?in=c:lvc,c:not-mine').circleSlugs).toEqual([
      'lvc',
    ])
  })

  it('falls back to my default scope when no picked circle is mine', () => {
    expect(variablesOf('/pooling?in=c:not-mine')).not.toHaveProperty(
      'circleSlugs'
    )
    expect(variablesOf('/pooling?in=c:lvc', new Set())).not.toHaveProperty(
      'circleSlugs'
    )
  })

  it('omits circleSlugs for "all my access"', () => {
    expect(variablesOf('/pooling?in=all')).not.toHaveProperty('circleSlugs')
    expect(variablesOf('/pooling?in=n:grand-lyon')).not.toHaveProperty(
      'circleSlugs'
    )
  })

  it('never turns dates into a strict availability filter', () => {
    const variables = variablesOf(
      '/pooling?from=2026-06-14&to=2026-06-15&qty=40'
    )

    expect(variables).not.toHaveProperty('startDate')
    expect(variables).not.toHaveProperty('endDate')
  })

  it('turns the page into the offset cursor', () => {
    expect(variablesOf('/pooling?page=1')).not.toHaveProperty('after')
    expect(variablesOf('/pooling?page=3').after).toBe(
      btoa(String(2 * SEARCH_PAGE_SIZE - 1))
    )
  })
})

describe('appliedSearchKeys', () => {
  it('lists only the URL keys that reached the API', () => {
    const state = parseUrl(
      '/pooling?q=barnum&cat=sono&in=c:lvc&page=2&free=1&radius=5&from=2026-06-14'
    )

    expect(
      [
        ...appliedSearchKeys(
          toSearchMaterialsVariables(state, new Set(['lvc']))
        ),
      ].sort()
    ).toEqual(['cat', 'free', 'in', 'page', 'q', 'radius'])
  })

  it('lists the price, relation and other criteria', () => {
    const state = parseUrl(
      '/pooling?budget=10&nodeposit=1&photos=1&new=1&comanaged=1&hidemine=1&sort=price'
    )

    expect(
      [
        ...appliedSearchKeys(toSearchMaterialsVariables(state, new Set())),
      ].sort()
    ).toEqual(['budget', 'comanaged', 'hidemine', 'new', 'nodeposit', 'photos'])
  })

  it('does not list "hidemine" while my materials are shown (the default)', () => {
    expect(
      appliedSearchKeys(
        toSearchMaterialsVariables(parseUrl('/pooling'), new Set())
      ).has('hidemine')
    ).toBe(false)
  })

  it('lists who a material is lent to only once sent, acting for a community', () => {
    const url = '/pooling?forcommunities=1'
    const applied = (actsForACommunity: boolean) =>
      appliedSearchKeys(
        toSearchMaterialsVariables(parseUrl(url), new Set(), {
          actsForACommunity,
        })
      ).has('forcommunities')

    expect(applied(true)).toBe(true)
    expect(applied(false)).toBe(false)
  })

  it('leaves out a scope that was dropped', () => {
    const state = parseUrl('/pooling?in=c:not-mine&in=n:grand-lyon')

    expect(
      appliedSearchKeys(toSearchMaterialsVariables(state, new Set(['lvc'])))
    ).toEqual(new Set())
  })
})

describe('appliedSearchKeys with networks', () => {
  it('counts a picked network as an applied "where"', () => {
    const state = parseUrl('/pooling?in=n:grand-lyon')

    expect(
      appliedSearchKeys(toSearchMaterialsVariables(state, new Set()))
    ).toEqual(new Set(['in']))
  })

  it('does not offer to relax the network of a dedicated space', () => {
    const options = { lockedNetworkSlug: 'isolated' }
    const variables = toSearchMaterialsVariables(
      parseUrl('/pooling'),
      new Set(),
      options
    )

    expect(appliedSearchKeys(variables, options)).toEqual(new Set())
  })
})

describe('toSearchFacetsVariables', () => {
  it('keeps the scope of the search and drops its pagination', () => {
    const variables = toSearchMaterialsVariables(
      parseUrl('/pooling?q=barnum&in=c:lvc,n:grand-lyon&cat=sono&page=3'),
      new Set(['lvc'])
    )

    expect(toSearchFacetsVariables(variables)).toEqual({
      searchTerms: 'barnum',
      circleSlugs: ['lvc'],
      networkIds: ['/networks/grand-lyon'],
      categoryIds: ['sono'],
    })
  })

  it('keeps the criteria (each counter is counted without its own) and drops the sort', () => {
    const variables = toSearchMaterialsVariables(
      parseUrl(
        '/pooling?free=1&budget=8&nodeposit=1&photos=1&new=1&comanaged=1&hidemine=1&forcommunities=1&sort=newest'
      ),
      new Set(),
      { now: new Date('2026-03-01T00:00:00Z'), actsForACommunity: true }
    )

    expect(toSearchFacetsVariables(variables)).toEqual({
      searchTerms: '',
      freeOnly: true,
      maxDailyCents: 800,
      withoutDeposit: true,
      withPhotos: true,
      publishedSince: '2026-01-30',
      excludeMine: true,
      coManagedOnly: true,
      lentToCommunities: true,
    })
  })
})

describe('publishedSinceDay', () => {
  it('is the UTC day 30 days before now, stable over the day', () => {
    expect(publishedSinceDay(new Date('2026-10-19T00:00:01Z'))).toBe(
      '2026-09-19'
    )
    expect(publishedSinceDay(new Date('2026-10-19T23:59:59Z'))).toBe(
      '2026-09-19'
    )
  })
})

describe('pageCursor', () => {
  it('encodes the offset of the last item of the previous page', () => {
    expect(pageCursor(1)).toBeUndefined()
    expect(pageCursor(2, 24)).toBe(btoa('23'))
    expect(pageCursor(2, 10)).toBe(btoa('9'))
  })
})

describe('memberCircleSlugs', () => {
  it('keeps the circles of active memberships only', () => {
    const user = {
      circleMemberships: {
        edges: [
          { node: { status: 'ok', circle: { slug: 'lvc' } } },
          { node: { status: 'accepted', circle: { slug: 'waiting' } } },
          { node: { status: 'ok', circle: { slug: '' } } },
          null,
          { node: { status: 'ok', circle: { slug: 'qcr' } } },
        ],
      },
    }

    expect([...memberCircleSlugs(user)]).toEqual(['lvc', 'qcr'])
  })

  it('is empty without a user', () => {
    expect(memberCircleSlugs(null).size).toBe(0)
  })
})

describe('where helpers', () => {
  it('split circles and networks, without duplicates', () => {
    const where = ['all', 'c:lvc', 'n:grand-lyon', 'c:lvc', 'n:vega']

    expect(whereCircleSlugs(where)).toEqual(['lvc'])
    expect(whereNetworkSlugs(where)).toEqual(['grand-lyon', 'vega'])
  })
})
