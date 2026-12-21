import { describe, expect, it } from 'vitest'

import { unitLabelFileName } from './labelUrlsUtils'

describe('unitLabelFileName', () => {
  it('uses the serial number when present', () => {
    expect(
      unitLabelFileName('rail-de-guidage', { serialNumber: 'SN-042', index: 0 })
    ).toBe('etiquette-rail-de-guidage-sn-042')
  })

  it('falls back to a 1-based unit index without a serial number', () => {
    expect(
      unitLabelFileName('rail-de-guidage', { serialNumber: null, index: 2 })
    ).toBe('etiquette-rail-de-guidage-unite-3')
  })

  it('appends the slugified variant when present', () => {
    expect(
      unitLabelFileName('t-shirt', {
        serialNumber: null,
        index: 0,
        variant: 'Rouge · M',
      })
    ).toBe('etiquette-t-shirt-unite-1-rouge-m')
  })

  it('leaves the file name unchanged without a variant', () => {
    expect(
      unitLabelFileName('t-shirt', { serialNumber: 'SN-1', index: 0 })
    ).toBe('etiquette-t-shirt-sn-1')
  })
})
