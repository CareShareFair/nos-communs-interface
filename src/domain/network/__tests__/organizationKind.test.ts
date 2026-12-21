import { describe, expect, it } from 'vitest'

import { NetworkOrganizationKind } from '@/graphql/api/generated'

import {
  isLocalAuthorityKind,
  organizationKindFromApi,
  organizationKindKey,
  showsNetworkTerritory,
} from '../organizationKind'

describe('organizationKindFromApi', () => {
  it('reads the case names the API returns', () => {
    expect(organizationKindFromApi(NetworkOrganizationKind.Association)).toBe(
      'association'
    )
    expect(organizationKindFromApi(NetworkOrganizationKind.Company)).toBe(
      'company'
    )
    expect(
      organizationKindFromApi(NetworkOrganizationKind.LocalAuthority)
    ).toBe('local_authority')
  })

  it('accepts the raw values too', () => {
    expect(organizationKindFromApi('association')).toBe('association')
    expect(organizationKindFromApi('local_authority')).toBe('local_authority')
  })

  it('is null when not told yet or unknown', () => {
    expect(organizationKindFromApi(null)).toBeNull()
    expect(organizationKindFromApi(undefined)).toBeNull()
    expect(organizationKindFromApi('')).toBeNull()
    expect(organizationKindFromApi('Cooperative')).toBeNull()
    expect(organizationKindFromApi('toString')).toBeNull()
  })
})

describe('isLocalAuthorityKind', () => {
  it('tells a local authority, whatever the spelling', () => {
    expect(isLocalAuthorityKind(NetworkOrganizationKind.LocalAuthority)).toBe(
      true
    )
    expect(isLocalAuthorityKind('local_authority')).toBe(true)
    expect(isLocalAuthorityKind(NetworkOrganizationKind.Association)).toBe(
      false
    )
    expect(isLocalAuthorityKind(null)).toBe(false)
  })
})

describe('organizationKindKey', () => {
  it('maps each kind to its translation key', () => {
    expect(organizationKindKey('association')).toBe('association')
    expect(organizationKindKey('company')).toBe('company')
    expect(organizationKindKey('local_authority')).toBe('localAuthority')
  })
})

describe('showsNetworkTerritory', () => {
  it('shows the territory block for a local authority on Signature only', () => {
    expect(
      showsNetworkTerritory({
        planSlug: 'signature',
        organizationKind: NetworkOrganizationKind.LocalAuthority,
      })
    ).toBe(true)
  })

  it('hides it on another plan', () => {
    expect(
      showsNetworkTerritory({
        planSlug: 'network',
        organizationKind: NetworkOrganizationKind.LocalAuthority,
      })
    ).toBe(false)
    expect(
      showsNetworkTerritory({
        planSlug: null,
        organizationKind: NetworkOrganizationKind.LocalAuthority,
      })
    ).toBe(false)
  })

  it('hides it for another kind, or none', () => {
    expect(
      showsNetworkTerritory({
        planSlug: 'signature',
        organizationKind: NetworkOrganizationKind.Company,
      })
    ).toBe(false)
    expect(
      showsNetworkTerritory({ planSlug: 'signature', organizationKind: null })
    ).toBe(false)
  })
})
