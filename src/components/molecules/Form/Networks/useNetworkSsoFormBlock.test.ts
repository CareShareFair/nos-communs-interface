import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

// Query result returned by the mocked `useQuery`; mutated per test to
// simulate the `EditFormNetworkDocument` query loading, then the network's
// `identityProvider` disappearing after a successful delete + refetch.
let mockQueryResult: { data: unknown; loading: boolean } = {
  data: undefined,
  loading: true,
}

vi.mock('@apollo/client/react', () => ({
  useQuery: () => mockQueryResult,
  useMutation: () => [vi.fn(), { loading: false }],
}))

vi.mock('@/routing', () => ({
  useParams: () => ({ slug: 'acme' }),
  generatePath: () => '/networks/acme',
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import { useNetworkSsoFormBlock } from './useNetworkSsoFormBlock'

const DEFAULT_VALUES = {
  displayName: '',
  oidcDiscoveryUrl: '',
  clientId: '',
  clientSecret: '',
  emailDomains: '',
  enabled: false,
}

const networkWithIdp = {
  id: 'network-1',
  slug: 'acme',
  identityProvider: {
    id: 'idp-1',
    displayName: 'Acme SSO',
    oidcDiscoveryUrl: 'https://idp.acme.com',
    clientId: 'client-1',
    emailDomains: ['acme.com'],
    enabled: true,
    keycloakAlias: 'acme-idp',
  },
}

const networkWithoutIdp = {
  id: 'network-1',
  slug: 'acme',
  identityProvider: null,
}

afterEach(() => {
  mockQueryResult = { data: undefined, loading: true }
})

describe('useNetworkSsoFormBlock form reset', () => {
  it('populates the form from the existing identity provider', () => {
    mockQueryResult = { loading: false, data: { network: networkWithIdp } }

    const { result } = renderHook(() => useNetworkSsoFormBlock())

    expect(result.current.methods.getValues()).toEqual({
      displayName: 'Acme SSO',
      oidcDiscoveryUrl: 'https://idp.acme.com',
      clientId: 'client-1',
      clientSecret: '',
      emailDomains: 'acme.com',
      enabled: true,
    })
  })

  it('resets the form to empty defaults once identityProvider goes null (e.g. after a successful delete)', () => {
    mockQueryResult = { loading: false, data: { network: networkWithIdp } }

    const { result, rerender } = renderHook(() => useNetworkSsoFormBlock())
    expect(result.current.methods.getValues('displayName')).toBe('Acme SSO')

    // Simulate the post-delete refetch: identityProvider is now null.
    mockQueryResult = { loading: false, data: { network: networkWithoutIdp } }
    act(() => {
      rerender()
    })

    expect(result.current.methods.getValues()).toEqual(DEFAULT_VALUES)
  })

  it('keeps the client secret empty after resetting to defaults', () => {
    mockQueryResult = { loading: false, data: { network: networkWithIdp } }
    const { result, rerender } = renderHook(() => useNetworkSsoFormBlock())

    mockQueryResult = { loading: false, data: { network: networkWithoutIdp } }
    act(() => {
      rerender()
    })

    expect(result.current.methods.getValues('clientSecret')).toBe('')
  })
})
