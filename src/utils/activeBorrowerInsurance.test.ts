import { describe, expect, it } from 'vitest'

import { actsAsMaterialOwner } from './activeBorrowerInsurance'

describe('actsAsMaterialOwner', () => {
  const owner = '/circles/valenciennes'

  it('is the owning community in its own context', () => {
    expect(actsAsMaterialOwner(owner, owner, true, '/users/leny')).toBe(true)
  })

  it('is not, booking in another community context, whatever the person administers', () => {
    expect(
      actsAsMaterialOwner(owner, '/circles/artres', true, '/users/leny')
    ).toBe(false)
  })

  it('is not, booking a community material in a personal context', () => {
    expect(
      actsAsMaterialOwner(owner, '/users/leny', false, '/users/leny')
    ).toBe(false)
  })

  it('is the person who owns their own material', () => {
    expect(
      actsAsMaterialOwner('/users/leny', '/circles/artres', true, '/users/leny')
    ).toBe(true)
  })

  it('is nobody without an owner', () => {
    expect(actsAsMaterialOwner(null, owner, true, '/users/leny')).toBe(false)
  })
})
