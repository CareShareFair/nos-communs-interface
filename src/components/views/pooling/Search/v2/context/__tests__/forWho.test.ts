import { describe, expect, it } from 'vitest'

import { administeredCircles, forWhoContextIri, resolveForWho } from '../forWho'

const membership = (
  slug: string,
  permission: string,
  status = 'ok',
  name = slug.toUpperCase()
) => ({ node: { status, permission, circle: { slug, name } } })

const user = {
  circleMemberships: {
    edges: [
      membership('qcr', 'Member'),
      membership('lvc', 'Administrator', 'ok', 'Lyon Vélo Club'),
      membership('mjc', 'Owner', 'ok', 'MJC'),
      membership('waiting', 'Owner', 'accepted'),
      null,
      { node: { status: 'ok', permission: 'Owner', circle: null } },
    ],
  },
}

describe('administeredCircles', () => {
  it('keeps the active memberships with a manager permission, by name', () => {
    expect(administeredCircles(user)).toEqual([
      { slug: 'lvc', name: 'Lyon Vélo Club' },
      { slug: 'mjc', name: 'MJC' },
    ])
  })

  it('is empty without a user or without managed circles', () => {
    expect(administeredCircles(null)).toEqual([])
    expect(
      administeredCircles({
        circleMemberships: { edges: [membership('qcr', 'Member')] },
      })
    ).toEqual([])
  })
})

describe('resolveForWho', () => {
  const administered = administeredCircles(user)

  it('keeps an explicit "me" or an administered circle', () => {
    expect(resolveForWho('me', administered, '/circles/lvc')).toEqual({
      value: 'me',
      rejected: null,
    })
    expect(resolveForWho('mjc', administered, null)).toEqual({
      value: 'mjc',
      rejected: null,
    })
  })

  it('falls back to me and reports a circle I do not administer', () => {
    expect(resolveForWho('qcr', administered, '/circles/lvc')).toEqual({
      value: 'me',
      rejected: 'qcr',
    })
  })

  it('defaults to the global context when it is an administered circle', () => {
    expect(resolveForWho(null, administered, '/circles/lvc').value).toBe('lvc')
  })

  it.each([
    ['a circle I only belong to', '/circles/qcr'],
    ['a network', '/networks/grand-lyon'],
    ['my user', '/users/camille'],
    ['no context', null],
  ])('defaults to me for %s', (_, contextIri) => {
    expect(resolveForWho(null, administered, contextIri)).toEqual({
      value: 'me',
      rejected: null,
    })
  })
})

describe('forWhoContextIri', () => {
  it('sends my own IRI for me, so the API never falls back to my last context', () => {
    expect(forWhoContextIri('me', '/users/camille')).toBe('/users/camille')
  })

  it('sends the circle IRI for a circle', () => {
    expect(forWhoContextIri('lvc', '/users/camille')).toBe('/circles/lvc')
  })
})
