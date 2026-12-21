import { describe, expect, it } from 'vitest'

import { LicenceExpiryState } from '@/graphql/api/generated'

import {
  formatLicenceDate,
  licenceExpiryNotice,
  suspendedSharingNetworks,
} from './licenceExpiry'

const grace = {
  expiryState: LicenceExpiryState.Grace,
  endDate: '2027-03-01T10:00:00+00:00',
  cutoffAt: '2027-03-16T10:00:00+00:00',
  postponementsLeft: 2,
  portalAvailable: true,
}

describe('licenceExpiryNotice', () => {
  it('says nothing while the licence runs, or without a licence', () => {
    expect(licenceExpiryNotice(null, true)).toEqual({ kind: 'none' })
    expect(
      licenceExpiryNotice(
        { ...grace, expiryState: LicenceExpiryState.Current },
        true
      )
    ).toEqual({ kind: 'none' })
  })

  it('announces the cut-off date and the postponements left during the grace period', () => {
    expect(licenceExpiryNotice(grace, true)).toEqual({
      kind: 'grace',
      endDate: grace.endDate,
      cutoffAt: grace.cutoffAt,
      postponementsLeft: 2,
      payment: 'portal',
    })
  })

  it('offers the portal only when the instance has one and the flag lets payments through', () => {
    expect(licenceExpiryNotice(grace, false)).toMatchObject({
      payment: 'contact',
    })
    expect(
      licenceExpiryNotice({ ...grace, portalAvailable: false }, true)
    ).toMatchObject({ payment: 'contact' })
  })

  it('never offers a negative number of postponements', () => {
    expect(
      licenceExpiryNotice({ ...grace, postponementsLeft: -1 }, true)
    ).toMatchObject({ postponementsLeft: 0 })
  })

  it('says what is suspended once the licence is cut off', () => {
    expect(
      licenceExpiryNotice(
        { ...grace, expiryState: LicenceExpiryState.CutOff },
        true
      )
    ).toEqual({
      kind: 'cutOff',
      endDate: grace.endDate,
      cutoffAt: grace.cutoffAt,
      payment: 'portal',
    })
  })

  it('stays silent on a grace period without a cut-off date', () => {
    expect(licenceExpiryNotice({ ...grace, cutoffAt: null }, true)).toEqual({
      kind: 'none',
    })
  })
})

describe('formatLicenceDate', () => {
  it('writes the date in full, in Paris time', () => {
    expect(formatLicenceDate('2027-03-15T23:30:00+00:00', 'fr')).toBe(
      '16 mars 2027'
    )
    expect(formatLicenceDate(null, 'fr')).toBe('')
  })
})

describe('suspendedSharingNetworks', () => {
  it('lists each network whose sharing is suspended once', () => {
    const vega = { id: '/networks/vega', name: 'VEGA', sharingActive: false }
    expect(
      suspendedSharingNetworks([
        vega,
        { id: '/networks/other', name: 'Other', sharingActive: true },
        null,
        vega,
      ])
    ).toEqual([vega])
  })
})
