import { describe, expect, it } from 'vitest'

import {
  FLEET_ALERT_STACK_PX,
  FLEET_ALERT_THUMB_PX,
  MAINTENANCE_DEFAULT_DAYS,
} from '../fleetSectionConstants'

describe('fleetSectionConstants', () => {
  it('keeps stack size derived from thumb', () => {
    expect(FLEET_ALERT_STACK_PX).toBe(Math.round(FLEET_ALERT_THUMB_PX * 1.32))
    expect(FLEET_ALERT_THUMB_PX).toBe(48)
  })

  it('default maintenance window is 30 days', () => {
    expect(MAINTENANCE_DEFAULT_DAYS).toBe(30)
  })
})
