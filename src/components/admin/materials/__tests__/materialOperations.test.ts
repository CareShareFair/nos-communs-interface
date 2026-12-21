import { describe, expect, it } from 'vitest'

import { materialStatusOp, materialStatusRequest } from '../materialOperations'

describe('materialStatusOp', () => {
  it('pauses a published material, publishes a paused one, offers nothing for a draft', () => {
    expect(materialStatusOp('published')).toBe('material.pause')
    expect(materialStatusOp('paused')).toBe('material.publish')
    expect(materialStatusOp('draft')).toBeNull()
    expect(materialStatusOp(null)).toBeNull()
  })

  it('builds no request for a draft', () => {
    expect(
      materialStatusRequest({
        id: '/materials/m-1',
        slug: 'tente',
        name: 'Tente',
        status: 'draft',
      } as Parameters<typeof materialStatusRequest>[0])
    ).toBeNull()
  })
})
