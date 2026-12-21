import { describe, expect, it } from 'vitest'

import { analyticsGroupsFor, appEnvironment } from './analyticsGroups'

const user = {
  circleMemberships: {
    edges: [
      {
        node: {
          circle: {
            id: '/circles/ressourcerie',
            slug: 'ressourcerie',
            _Id: 'c-uuid',
          },
        },
      },
    ],
  },
  networkMemberships: {
    edges: [
      {
        node: {
          network: { id: '/networks/clisson', slug: 'clisson', _Id: 'n-uuid' },
        },
      },
    ],
  },
} as any

describe('analyticsGroupsFor', () => {
  it('maps a community context to its UUID', () => {
    expect(analyticsGroupsFor(user, '/circles/ressourcerie')).toEqual({
      network: null,
      community: 'c-uuid',
    })
  })

  it('maps a network context to its UUID', () => {
    expect(analyticsGroupsFor(user, '/networks/clisson')).toEqual({
      network: 'n-uuid',
      community: null,
    })
  })

  it('has no group in a personal context or an unknown one', () => {
    expect(analyticsGroupsFor(user, '/users/me')).toEqual({
      network: null,
      community: null,
    })
    expect(analyticsGroupsFor(user, '/circles/other')).toEqual({
      network: null,
      community: null,
    })
    expect(analyticsGroupsFor(user, null)).toEqual({
      network: null,
      community: null,
    })
  })
})

describe('appEnvironment', () => {
  it.each([
    ['localhost', 'development'],
    ['vega.local', 'development'],
    ['preprod.communo.app', 'preprod'],
    ['www.preprod.communo.app', 'preprod'],
    ['communo.app', 'production'],
    ['ville-x.espaces.communo.app', 'production'],
    ['materiel.ville-x.fr', 'production'],
  ])('%s is %s', (hostname, env) => {
    expect(appEnvironment(hostname)).toBe(env)
  })
})
