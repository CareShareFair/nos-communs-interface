import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const flags = vi.hoisted(() => ({ portal: false }))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { count?: number }) =>
      options?.count === undefined ? key : `${key}:${options.count}`,
    i18n: { language: 'fr' },
  }),
}))
vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))
vi.mock('@/hooks/featureFlags', () => ({
  useSubscriptionPortalFeature: () => flags.portal,
}))
vi.mock('@/routing', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))
vi.mock('@/licensing/openLicensingPortal', () => ({
  openLicensingPortal: vi.fn(() => new Promise(() => {})),
}))

import {
  LicenceExpiryNotice__SubscriptionFragment,
  LicenceExpiryState,
  SubscriptionStatusType,
} from '@/graphql/api/generated'
import { openLicensingPortal } from '@/licensing/openLicensingPortal'

import { LicenceExpiryNotice } from '../LicenceExpiryNotice'

const NETWORK_IRI = '/networks/vega'

const grace: LicenceExpiryNotice__SubscriptionFragment = {
  __typename: 'NetworkSubscription',
  id: '/network_subscriptions/1',
  status: SubscriptionStatusType.WaitingPayment,
  endDate: '2027-03-01T10:00:00+00:00',
  cutoffAt: '2027-03-16T10:00:00+00:00',
  postponementsLeft: 2,
  expiryState: LicenceExpiryState.Grace,
  portalAvailable: true,
}

/** Records the variables of every operation sent, and answers the postponement. */
const recordingClient = (sent: Record<string, unknown>[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          sent.push(operation.variables)
          observer.next({
            data: {
              postponeLicenceCutoffNetworkSubscription: {
                __typename: 'postponeLicenceCutoffNetworkSubscriptionPayload',
                networkSubscription: {
                  ...grace,
                  cutoffAt: '2027-03-31T10:00:00+00:00',
                  postponementsLeft: 1,
                },
              },
            },
          })
          observer.complete()
        })
    ),
  })

const renderNotice = (
  subscription: LicenceExpiryNotice__SubscriptionFragment,
  sent: Record<string, unknown>[] = []
) =>
  render(
    <ApolloProvider client={recordingClient(sent)}>
      <ChakraProvider value={defaultSystem}>
        <LicenceExpiryNotice
          networkIri={NETWORK_IRI}
          subscription={subscription}
        />
      </ChakraProvider>
    </ApolloProvider>
  )

const prefix = 'networks.edit.subscription.expiry'

describe('LicenceExpiryNotice', () => {
  beforeEach(() => {
    flags.portal = false
  })

  it('shows nothing while the licence runs', () => {
    const { container } = renderNotice({
      ...grace,
      expiryState: LicenceExpiryState.Current,
    })
    expect(container).toBeEmptyDOMElement()
  })

  it('offers to contact the team, and a postponement, while payments are not open', async () => {
    const sent: Record<string, unknown>[] = []
    renderNotice(grace, sent)

    expect(screen.getByText(`${prefix}.grace.title`)).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: `${prefix}.contact` })
    ).toHaveAttribute('href', '/contact')

    await userEvent.click(
      screen.getByRole('button', { name: `${prefix}.grace.postpone:2` })
    )
    await waitFor(() => expect(sent).toEqual([{ id: grace.id }]))
  })

  it('hands the manager over to the portal when payments are open', async () => {
    flags.portal = true
    renderNotice(grace)

    await userEvent.click(screen.getByRole('button', { name: `${prefix}.pay` }))
    expect(openLicensingPortal).toHaveBeenCalledWith(NETWORK_IRI)
  })

  it('offers no postponement once both are used', () => {
    renderNotice({ ...grace, postponementsLeft: 0 })
    expect(
      screen.queryByRole('button', { name: /grace\.postpone/ })
    ).not.toBeInTheDocument()
  })

  it('says what is suspended after the cut-off', () => {
    renderNotice({ ...grace, expiryState: LicenceExpiryState.CutOff })
    expect(screen.getByText(`${prefix}.cutOff.title`)).toBeInTheDocument()
    expect(screen.getByText(`${prefix}.cutOff.restore`)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /grace\.postpone/ })
    ).not.toBeInTheDocument()
  })
})
