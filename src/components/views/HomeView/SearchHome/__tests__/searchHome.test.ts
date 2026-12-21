import { describe, expect, it } from 'vitest'

import { loadSearchParams } from '@/components/views/pooling/Search/v2/searchParams'

import {
  categoryImagesBySlug,
  categorySearchUrl,
  communitySearchUrl,
  communityTypeKey,
  homeCommunities,
  popularRootCategories,
} from '../searchHome'

const category = (
  id: string,
  slug: string,
  count: number,
  parentId: string | null = null
) => ({ id, slug, label: slug.toUpperCase(), parentId, count })

describe('popularRootCategories', () => {
  it('keeps the six most counted root categories', () => {
    const categories = [
      category('a', 'mobilier', 40),
      category('a1', 'chaises', 90, 'a'),
      category('b', 'sono', 12),
      category('c', 'tentes', 30),
      category('d', 'outils', 8),
      category('e', 'sport', 25),
      category('f', 'vehicules', 3),
      category('g', 'jeux', 50),
      category('h', 'vide', 0),
    ]

    expect(
      popularRootCategories(categories, new Map()).map((item) => item.slug)
    ).toEqual(['jeux', 'mobilier', 'tentes', 'sport', 'sono', 'outils'])
  })

  it('merges homonym slugs and attaches the image of their slug', () => {
    const categories = [
      category('0b0e7a52-2c1f-4b8e-9d55-5d1f3a0c9e01', 'mobilier', 40),
      category('6f1d2c3b-7a8e-4f90-8b12-3c4d5e6f7a02', 'mobilier', 40),
    ]
    const images = new Map([['mobilier', 'https://cdn/mobilier.jpg']])

    expect(popularRootCategories(categories, images)).toEqual([
      {
        slug: 'mobilier',
        label: 'MOBILIER',
        count: 40,
        imageUrl: 'https://cdn/mobilier.jpg',
      },
    ])
  })

  it('reads missing counters as no category', () => {
    expect(popularRootCategories(null, new Map())).toEqual([])
  })
})

describe('categoryImagesBySlug', () => {
  // The IRI of a category carries its slug (the API identifier), never the UUID the facet
  // counters use: images can only be matched by slug.
  it('indexes the images by category slug, the first one winning for homonyms', () => {
    const images = categoryImagesBySlug({
      materialCategories: {
        edges: [
          {
            node: {
              id: '/material_categories/mobilier',
              slug: 'mobilier',
              image: { id: 'i1', contentUrl: 'https://cdn/1.jpg' },
            },
          },
          {
            node: {
              id: '/material_categories/mobilier',
              slug: 'mobilier',
              image: { id: 'i2', contentUrl: 'https://cdn/2.jpg' },
            },
          },
          {
            node: {
              id: '/material_categories/sono',
              slug: 'sono',
              image: undefined,
            },
          },
        ],
      },
    })

    expect(Array.from(images.entries())).toEqual([
      ['mobilier', 'https://cdn/1.jpg'],
    ])
  })

  it('matches the facet categories, identified by UUID', () => {
    const images = categoryImagesBySlug({
      materialCategories: {
        edges: [
          {
            node: {
              id: '/material_categories/mobilier',
              slug: 'mobilier',
              image: { id: 'i1', contentUrl: 'https://cdn/1.jpg' },
            },
          },
        ],
      },
    })

    expect(
      popularRootCategories(
        [category('0b0e7a52-2c1f-4b8e-9d55-5d1f3a0c9e01', 'mobilier', 40)],
        images
      )[0].imageUrl
    ).toBe('https://cdn/1.jpg')
  })
})

describe('homeCommunities', () => {
  const lvc = { slug: 'lvc', name: 'Lyon Vélo Club' }
  const qcr = { slug: 'qcr', name: 'Quartier Croix-Rousse' }
  const mjc = { slug: 'mjc', name: 'MJC Monplaisir' }
  const memberships = [
    { permission: 'Administrator', circle: lvc },
    { permission: 'Member', circle: qcr },
    { permission: 'Owner', circle: mjc },
    { permission: 'Member', circle: lvc },
  ]

  it('adds my role and the counters, most counted first', () => {
    expect(
      homeCommunities(memberships, [
        { slug: 'qcr', name: 'QCR', count: 41 },
        { slug: 'lvc', name: 'LVC', count: 14 },
      ])
    ).toEqual([
      { circle: qcr, role: 'member', count: 41 },
      { circle: lvc, role: 'admin', count: 14 },
      { circle: mjc, role: 'owner', count: 0 },
    ])
  })

  it('leaves the counters unknown while the facets are', () => {
    expect(
      homeCommunities(memberships, null).map(({ circle, count }) => [
        circle.slug,
        count,
      ])
    ).toEqual([
      ['lvc', null],
      ['mjc', null],
      ['qcr', null],
    ])
  })
})

describe('communityTypeKey', () => {
  it.each([
    ['Association', 'communities.new.type.association'],
    ['LocalAuthority', 'communities.new.type.localAuthority'],
    ['ThirdPlace', 'communities.new.type.thirdPlace'],
    [null, null],
  ])('maps %s to %s', (type, key) => {
    expect(communityTypeKey(type)).toBe(key)
  })
})

describe('search links', () => {
  it('opens the search of a category', () => {
    const url = categorySearchUrl('sono-lumiere')

    expect(url.startsWith('/pooling?')).toBe(true)
    expect(loadSearchParams(url.slice(url.indexOf('?'))).cat).toEqual([
      'sono-lumiere',
    ])
  })

  it('opens the search inside a community', () => {
    const url = communitySearchUrl('lvc')

    expect(url.startsWith('/pooling?')).toBe(true)
    expect(loadSearchParams(url.slice(url.indexOf('?'))).in).toEqual(['c:lvc'])
  })
})
