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
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import { BrandDraftProvider } from '../brandDraft'
import { NetworkSurfaceSettings } from '../NetworkSurfaceSettings'

const NETWORK_IRI = '/networks/vega'

const DRAFT = {
  color: '#1A66FF',
  textColor: '',
  backgroundLight: '',
  backgroundDark: '',
  senderName: '',
  replyTo: '',
  welcome: '',
  signature: '',
  hidePoweredBy: false,
}

/**
 * A link that records what was actually sent.
 *
 * `MockedProvider` cannot answer this question. Its mocks are matched by variables, so a test
 * written against them asserts the literal it wrote itself — the first version of this file
 * checked `mocks[0].result.data…id`, which passed with the mutation deleted — and an unmatched
 * request surfaces through Apollo's `onError`, which this component turns into a toast rather
 * than a failure.
 */
const recordingClient = (sent: Record<string, unknown>[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      sent.push(operation.variables.input as Record<string, unknown>)

      return new Observable((observer) => {
        observer.next({
          data: {
            updateNetwork: {
              __typename: 'updateNetworkPayload',
              network: {
                __typename: 'Network',
                id: NETWORK_IRI,
                primaryColor: '#1A66FF',
                primaryTextColor: null,
                backgroundColorLight: null,
                backgroundColorDark: null,
                emailSenderName: null,
                emailReplyTo: null,
                emailWelcomeMessage: null,
                emailSignature: null,
                hidePoweredBy: false,
                customCss: null,
                logo: null,
                squareIcon: null,
                emailLogo: null,
                cover: null,
                emailFooterLogo: null,
                favicon: null,
              },
            },
          },
        })
        observer.complete()
      })
    }),
  })

const renderSettings = (sent: Record<string, unknown>[]) =>
  render(
    <ApolloProvider client={recordingClient(sent)}>
      <ChakraProvider value={defaultSystem}>
        <BrandDraftProvider initial={DRAFT}>
          <NetworkSurfaceSettings
            networkIri={NETWORK_IRI}
            slug="vega"
            stored={{ light: null, dark: null }}
            onSaved={() => undefined}
          />
        </BrandDraftProvider>
      </ChakraProvider>
    </ApolloProvider>
  )

const swatch = (key: string) =>
  screen.getByRole('button', {
    name: `networks.settings.branding.surfaces.preset.${key}`,
  })

const hexField = (appearance: 'light' | 'dark') =>
  screen.getByRole('textbox', {
    name: `networks.settings.branding.surfaces.hexLabel.${appearance}`,
  })

/**
 * The page colour, chosen and stored.
 *
 * Every assertion here is about what left the component: which field, and which value. Going back
 * to the platform's colours has to store null rather than the hex it happens to equal today, and a
 * colour belonging to the other colour mode has to leave nothing at all — the API refuses it too,
 * but a screen that accepts an unreadable page and then reports a server error has already wasted
 * the one moment somebody was looking.
 */
describe('NetworkSurfaceSettings', () => {
  it('stores a page colour when its swatch is picked', async () => {
    const sent: Record<string, unknown>[] = []
    renderSettings(sent)

    await userEvent.click(swatch('blanc'))

    await waitFor(() =>
      expect(sent).toEqual([
        { id: NETWORK_IRI, backgroundColorLight: '#FFFFFF' },
      ])
    )
  })

  it('stores nothing at all when the platform default is picked', async () => {
    const sent: Record<string, unknown>[] = []
    renderSettings(sent)

    await userEvent.click(swatch('noir'))
    await waitFor(() => expect(sent).toHaveLength(1))
    await waitFor(() => expect(swatch('ardoise')).toBeEnabled())

    await userEvent.click(swatch('ardoise'))

    await waitFor(() =>
      expect(sent).toEqual([
        { id: NETWORK_IRI, backgroundColorDark: '#07080A' },
        { id: NETWORK_IRI, backgroundColorDark: null },
      ])
    )
  })

  /** Emptying the field is a decision, and it used to be the one thing that never reached the API. */
  it('stores nothing at all when the field is emptied', async () => {
    const sent: Record<string, unknown>[] = []
    renderSettings(sent)

    await userEvent.type(hexField('light'), '#F4F5F7')
    await userEvent.tab()
    await waitFor(() => expect(sent).toHaveLength(1))

    await userEvent.clear(hexField('light'))
    await userEvent.tab()

    await waitFor(() =>
      expect(sent[1]).toEqual({ id: NETWORK_IRI, backgroundColorLight: null })
    )
  })

  it('refuses a colour that belongs to the other colour mode', async () => {
    const sent: Record<string, unknown>[] = []
    renderSettings(sent)

    await userEvent.type(hexField('light'), '#2D3748')
    await userEvent.tab()

    expect(
      screen.getByText('networks.settings.branding.surfaces.verdict.tooDark')
    ).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('says when a page is so light that only borders separate the cards', async () => {
    renderSettings([])

    await userEvent.click(swatch('blanc'))

    expect(
      screen.getByText('networks.settings.branding.surfaces.verdict.borderOnly')
    ).toBeInTheDocument()
  })
})
