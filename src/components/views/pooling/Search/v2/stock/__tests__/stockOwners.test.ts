import { describe, expect, it } from 'vitest'

import { parseStockCombination } from '../stockCombination'
import {
  noCovers,
  noOwners,
  type OwnerHit,
  stockCovers,
  stockOwners,
} from '../stockOwners'
import { combinationJson, insufficientJson } from './stockFixtures'

const hits: OwnerHit[] = [
  {
    id: '/materials/m-1',
    slug: 'chaise-enfant',
    mainOwnershipCircle: {
      name: 'Quartier Croix-Rousse',
      logo: { contentUrl: '/media/images/logo-croix-rousse' },
    },
    mainOwnershipUser: null,
    coverImage: { contentUrl: '/media/images/chaise-enfant' },
  },
  {
    id: '/materials/m-2',
    slug: 'chaise-pliante',
    mainOwnershipCircle: { name: 'Ville de Villeurbanne', logo: null },
    mainOwnershipUser: null,
  },
  {
    id: '/materials/m-3',
    slug: 'other-slug',
    mainOwnershipCircle: null,
    mainOwnershipUser: {
      fullname: 'Camille Dupont',
      avatar: { contentUrl: '/media/images/avatar-camille' },
    },
  },
]

describe('stockOwners', () => {
  const lines = parseStockCombination(combinationJson())!.lines

  it('finds the logo of the community that lends a line, by the slug of its material', () => {
    expect(stockOwners(hits)(lines[0])).toEqual({
      label: 'Quartier Croix-Rousse',
      src: '/media/images/logo-croix-rousse',
      kind: 'circle',
    })
  })

  it('keeps the label without a logo: its initials stand for it', () => {
    expect(stockOwners(hits)(lines[1])).toEqual({
      label: 'Ville de Villeurbanne',
      src: null,
      kind: 'circle',
    })
  })

  it('falls back on the uuid of the material, that the hit carries as an IRI', () => {
    const owner = stockOwners(hits)(lines[2])

    expect(owner.src).toBe('/media/images/avatar-camille')
    expect(owner.kind).toBe('user')
    // The API's label leads: the hit only brings the picture.
    expect(owner.label).toBe('MJC Monplaisir')
  })

  it('names a line without lender after the hit, else after its material', () => {
    const unnamed = parseStockCombination(insufficientJson())!.lines[1]

    expect(stockOwners(hits)(unnamed)).toEqual({
      label: 'Camille Dupont',
      src: '/media/images/avatar-camille',
      kind: 'user',
    })
    expect(noOwners(unnamed)).toEqual({
      label: 'Chaise coque blanche',
      src: null,
      kind: 'circle',
    })
  })

  it('shows initials only when the material is not on the page', () => {
    expect(stockOwners([])(lines[0])).toEqual({
      label: 'Quartier Croix-Rousse',
      src: null,
      kind: 'circle',
    })
  })
})

describe('stockCovers', () => {
  const lines = parseStockCombination(combinationJson())!.lines

  it('finds the main picture of a line by the slug or the uuid of its material', () => {
    const coverOf = stockCovers(hits)
    expect(coverOf(lines[0])).toBe('/media/images/chaise-enfant')
    // Same uuid, another slug: found; without a picture: the placeholder stands.
    expect(coverOf(lines[2])).toBeNull()
    expect(coverOf(lines[1])).toBeNull()
    expect(noCovers(lines[0])).toBeNull()
  })
})
