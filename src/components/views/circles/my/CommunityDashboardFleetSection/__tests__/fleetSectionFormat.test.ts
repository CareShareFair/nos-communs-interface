import { describe, expect, it } from 'vitest'

import { formatMaintenanceListDayMonth } from '../fleetSectionFormat'

describe('formatMaintenanceListDayMonth', () => {
  it('formats ISO date as DD/MM local', () => {
    expect(formatMaintenanceListDayMonth('2026-03-09T12:00:00.000Z')).toMatch(
      /^\d{2}\/\d{2}$/
    )
  })

  it('returns em dash for invalid date', () => {
    expect(formatMaintenanceListDayMonth('invalid')).toBe('—')
    expect(formatMaintenanceListDayMonth('')).toBe('—')
  })
})
