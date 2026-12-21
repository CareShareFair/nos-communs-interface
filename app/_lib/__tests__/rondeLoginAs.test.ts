import { describe, expect, it } from 'vitest'

import { rondeLoginAsTarget } from '../rondeLoginAs'

describe('rondeLoginAsTarget', () => {
  it('forwards the signed query untouched to the API', () => {
    expect(
      rondeLoginAsTarget(
        'https://api.preprod.communo.app/',
        '?persona=marion%40bernard.host&ts=1800000000&sig=abc'
      )
    ).toBe(
      'https://api.preprod.communo.app/ronde/login-as?persona=marion%40bernard.host&ts=1800000000&sig=abc'
    )
  })

  it('leads nowhere without a configured API', () => {
    expect(rondeLoginAsTarget(undefined, '?persona=x')).toBeNull()
    expect(rondeLoginAsTarget('', '?persona=x')).toBeNull()
  })
})
