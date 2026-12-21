import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { describe, expect, it } from 'vitest'

import {
  deriveTerritoryLookupState,
  isSiretAcceptable,
} from '../territoryLookupState'

const VALID = '20007116500019'
const FOUND = {
  siren: '200071165',
  name: 'La Roche-sur-Yon Agglomération',
  type: 'CA',
  population: 96512,
}

const apiError = (status: number) =>
  new CombinedGraphQLErrors({
    errors: [{ message: 'refused', extensions: { status } }],
  })

const derive = (
  overrides: Partial<Parameters<typeof deriveTerritoryLookupState>[0]>
) =>
  deriveTerritoryLookupState({
    digits: VALID,
    settledDigits: VALID,
    loading: false,
    ...overrides,
  })

describe('deriveTerritoryLookupState', () => {
  it('waits for 14 digits', () => {
    expect(derive({ digits: '' })).toEqual({ status: 'empty' })
    expect(derive({ digits: '200071' })).toEqual({
      status: 'incomplete',
      digits: 6,
    })
  })

  it('catches a wrong key without asking the API', () => {
    expect(derive({ digits: '20007116500018' })).toEqual({ status: 'invalid' })
  })

  it('is loading while the person types and while the API answers', () => {
    expect(derive({ settledDigits: '2000711650001' })).toEqual({
      status: 'loading',
    })
    expect(derive({ loading: true })).toEqual({ status: 'loading' })
  })

  it('shows the local authority the directory found', () => {
    expect(derive({ data: FOUND })).toEqual({
      status: 'found',
      territory: FOUND,
    })
  })

  it('maps the API refusals to what the person can do', () => {
    expect(derive({ error: apiError(400) })).toEqual({ status: 'invalid' })
    expect(derive({ error: apiError(404) })).toEqual({ status: 'unknown' })
    expect(derive({ error: apiError(503) })).toEqual({ status: 'unavailable' })
    expect(derive({ error: new Error('Failed to fetch') })).toEqual({
      status: 'unavailable',
    })
  })
})

describe('isSiretAcceptable', () => {
  it('lets the form go on when the directory found it or could not answer', () => {
    expect(isSiretAcceptable('found')).toBe(true)
    expect(isSiretAcceptable('unavailable')).toBe(true)
    expect(isSiretAcceptable('unknown')).toBe(false)
    expect(isSiretAcceptable('invalid')).toBe(false)
    expect(isSiretAcceptable('loading')).toBe(false)
    expect(isSiretAcceptable('incomplete')).toBe(false)
  })
})
