/**
 * The DNS records a domain's owner has to create, derived from the claim.
 *
 * Pure on purpose: this is the one place the instructions are worded, so the panel and its
 * tests read the same list — and a change to what the backend expects breaks a test here
 * rather than a customer's onboarding.
 */

export interface ClaimedDomain {
  host: string
  apiHost: string
  status: string
  challengeRecordName?: string | null
  verificationToken?: string | null
  cnameTarget?: string | null
}

export interface DnsRecordInstruction {
  type: 'CNAME' | 'TXT'
  name: string
  value: string
}

/**
 * Records still required for this domain to come alive. Empty once it serves: instructions
 * for a live domain are noise, and showing them reads as "something is still wrong".
 */
export const dnsRecordsFor = (
  domain: ClaimedDomain
): DnsRecordInstruction[] => {
  if (domain.status === 'Active') {
    return []
  }

  const records: DnsRecordInstruction[] = []

  // Ownership proof first: it is the record people forget, because pointing feels sufficient.
  if (domain.challengeRecordName && domain.verificationToken) {
    records.push({
      type: 'TXT',
      name: domain.challengeRecordName,
      value: domain.verificationToken,
    })
  }

  if (domain.cnameTarget) {
    records.push(
      { type: 'CNAME', name: domain.host, value: domain.cnameTarget },
      { type: 'CNAME', name: domain.apiHost, value: domain.cnameTarget }
    )
  }

  return records
}
