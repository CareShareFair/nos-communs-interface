import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import { NetworkTerritoryForm } from '../NetworkTerritoryForm'
import type { NetworkTerritoryData } from '../networkTerritoryView'

const UNKNOWN_SIRET = '20007116500027'

const DECLARED: NetworkTerritoryData = {
  territorySiret: UNKNOWN_SIRET,
  territoryName: 'Syndicat mixte',
  territoryPopulation: 5000,
  territoryPopulationSource: 'declared',
  territoryPopulationValidated: false,
  billablePopulationStatus: 'pending_validation',
}

type Sent = { operationName: string; variables: Record<string, unknown> }

/** The directory does not know the SIRET (404); the mutation fails, which is enough here. */
const apiClient = (sent: Sent[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          sent.push({
            operationName: operation.operationName ?? '',
            variables: operation.variables,
          })
          observer.next({
            errors: [{ message: 'Unknown SIRET', extensions: { status: 404 } }],
          })
          observer.complete()
        })
    ),
  })

const show = (sent: Sent[]) =>
  render(
    <ApolloProvider client={apiClient(sent)}>
      <ChakraProvider value={defaultSystem}>
        <NetworkTerritoryForm
          networkId="/networks/le-cadran"
          network={DECLARED}
          onDone={() => {}}
        />
      </ChakraProvider>
    </ApolloProvider>
  )

describe('NetworkTerritoryForm', () => {
  it('neither removes the local authority nor drops its SIRET', () => {
    show([])

    expect(
      screen.queryByRole('button', {
        name: 'networks.edit.territory.actions.remove',
      })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('territory.declaration.toggle')
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText(/territory.search.label/)).toBeInTheDocument()
  })

  it('keeps the declared population with the SIRET the directory does not know', async () => {
    const sent: Sent[] = []
    show(sent)

    expect(
      await screen.findByDisplayValue('Syndicat mixte')
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: 'networks.edit.territory.actions.save',
        })
      ).toBeEnabled()
    )
    fireEvent.click(
      screen.getByRole('button', {
        name: 'networks.edit.territory.actions.save',
      })
    )

    await waitFor(() =>
      expect(
        sent.find((s) => s.operationName === 'UpdateNetworkTerritory')
          ?.variables.input
      ).toEqual({
        id: '/networks/le-cadran',
        siret: UNKNOWN_SIRET,
        declaredTerritoryName: 'Syndicat mixte',
        declaredPopulation: 5000,
      })
    )
  })
})
