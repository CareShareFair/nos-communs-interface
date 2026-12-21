import { describe, expect, it } from 'vitest'

import { dnsRecordsFor } from './domainDnsRecords'

const base = {
  host: 'mutualiser.ville-x.fr',
  apiHost: 'api.mutualiser.ville-x.fr',
  cnameTarget: 'hurricane.communo.app',
}

/**
 * These instructions are what a town hall's IT person actually types into their registrar.
 * A wrong or missing line here does not error anywhere — it produces a domain stuck in
 * PendingDns and a support ticket that starts "it says waiting".
 */
describe('dnsRecordsFor', () => {
  it('lists the proof first, then both CNAMEs, for a customer domain', () => {
    const records = dnsRecordsFor({
      ...base,
      status: 'PendingDns',
      challengeRecordName: '_communo-challenge.mutualiser.ville-x.fr',
      verificationToken: 'jeton',
    })

    expect(records).toEqual([
      {
        type: 'TXT',
        name: '_communo-challenge.mutualiser.ville-x.fr',
        value: 'jeton',
      },
      {
        type: 'CNAME',
        name: 'mutualiser.ville-x.fr',
        value: 'hurricane.communo.app',
      },
      {
        type: 'CNAME',
        name: 'api.mutualiser.ville-x.fr',
        value: 'hurricane.communo.app',
      },
    ])
  })

  it('lists no TXT for a host under our own base, which has nothing to prove', () => {
    const records = dnsRecordsFor({
      ...base,
      status: 'DnsOk',
      challengeRecordName: null,
      verificationToken: null,
    })

    expect(records.map((r) => r.type)).toEqual(['CNAME', 'CNAME'])
  })

  it('shows nothing once the domain serves', () => {
    expect(
      dnsRecordsFor({
        ...base,
        status: 'Active',
        challengeRecordName: '_communo-challenge.mutualiser.ville-x.fr',
        verificationToken: 'jeton',
      })
    ).toEqual([])
  })
})
