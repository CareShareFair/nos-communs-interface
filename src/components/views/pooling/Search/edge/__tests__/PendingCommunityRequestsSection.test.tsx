import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen, waitFor, within } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { PendingCommunityRequestsSection } from '../PendingCommunityRequestsSection'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const env = vi.hoisted(() => ({ user: null as unknown }))

// The auth user only carries active memberships (`status_list: ["accepted", "ok"]`): the
// section must not rely on it to find the pending ones.
vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: env.user }) }))

let sent: string[]
let pending: Array<[string, string]>

const membershipEdge = ([slug, name]: [string, string]) => ({
  __typename: 'CircleMembershipEdge',
  node: {
    __typename: 'CircleMembership',
    id: `/circle_memberships/${slug}`,
    status: 'pending',
    circle: {
      __typename: 'Circle',
      id: `/circles/${slug}`,
      slug,
      name,
      city: 'Lyon',
      logo: null,
      insuranceCertificateDocument: null,
    },
  },
})

const renderSection = () => {
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      sent.push(operation.operationName ?? '')
      return new Observable<any>((observer) => {
        observer.next({
          data: {
            currentUser: {
              __typename: 'User',
              id: '/users/camille',
              circleMemberships: {
                __typename: 'CircleMembershipCursorConnection',
                edges: pending.map(membershipEdge),
              },
            },
          },
        })
        observer.complete()
      })
    }),
  })

  render(
    <ApolloProvider client={client}>
      <PendingCommunityRequestsSection />
    </ApolloProvider>
  )
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

beforeEach(() => {
  sent = []
  pending = []
  env.user = {
    id: '/users/camille',
    gender: 'female',
    circleMemberships: {
      edges: [
        {
          node: {
            status: 'ok',
            circle: { id: '/circles/lvc', slug: 'lvc', name: 'LVC' },
          },
        },
      ],
    },
  }
})

describe('PendingCommunityRequestsSection', () => {
  it('lists the pending requests asked to the API, linked to their community', async () => {
    pending = [['qcr', 'Quartier Croix-Rousse']]
    renderSection()

    const section = await screen.findByRole('region', {
      name: 'pooling.search.pendingRequests.title',
    })
    expect(within(section).getByRole('link')).toHaveAttribute(
      'href',
      '/communities/qcr'
    )
    expect(section).toHaveTextContent('Quartier Croix-Rousse')
    expect(sent).toEqual(['PendingCommunityRequests'])
  })

  it('shows nothing without a pending request', async () => {
    renderSection()

    await waitFor(() => expect(sent).toEqual(['PendingCommunityRequests']))
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(
      screen.queryByText('pooling.search.pendingRequests.title')
    ).not.toBeInTheDocument()
  })

  it('asks nothing while signed out', async () => {
    env.user = null
    renderSection()

    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(sent).toEqual([])
  })
})
