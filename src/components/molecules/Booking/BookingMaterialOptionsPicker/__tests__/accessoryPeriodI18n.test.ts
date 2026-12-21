import { describe, expect, it } from 'vitest'

import { accessoryPeriodShortI18nKey } from '../accessoryPeriodI18n'

describe('accessoryPeriodShortI18nKey', () => {
  it('maps canonical period types', () => {
    expect(accessoryPeriodShortI18nKey('day')).toBe(
      'pooling.booking.addons.accessoryPeriodShort.day'
    )
    expect(accessoryPeriodShortI18nKey('HALF-DAY')).toBe(
      'pooling.booking.addons.accessoryPeriodShort.halfDay'
    )
  })

  it('defaults unknown types to day', () => {
    expect(accessoryPeriodShortI18nKey('unknown')).toBe(
      'pooling.booking.addons.accessoryPeriodShort.day'
    )
  })
})
