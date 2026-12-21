import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' },
  }),
}))

vi.mock('react-toastify', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

import { NetworkOrganizationKind } from '@/graphql/api/generated'

import {
  type NetworkOrganizationKindData,
  NetworkOrganizationKindForm,
} from '../NetworkOrganizationKindForm'

const NETWORK_ID = '/networks/le-cadran'
const SIRET = '20007116500019'

const NONE: NetworkOrganizationKindData = {
  organizationKind: null,
  territorySiret: null,
  territoryName: null,
  territoryPopulation: null,
  territoryPopulationSource: null,
  territoryPopulationValidated: false,
  billablePopulationStatus: 'missing',
}

const LOCAL_AUTHORITY: NetworkOrganizationKindData = {
  ...NONE,
  organizationKind: NetworkOrganizationKind.LocalAuthority,
  territorySiret: SIRET,
  territoryName: 'La Roche-sur-Yon Agglomération',
  territoryPopulation: 96512,
  territoryPopulationSource: 'beffroi',
  billablePopulationStatus: 'ready',
}

type Sent = { operationName: string; variables: Record<string, unknown> }

/** Answers like the API: the directory knows one SIRET; the mutation echoes the network. */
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
          if (operation.operationName === 'TerritoryLookup') {
            observer.next({
              data: {
                territoryLookup: {
                  __typename: 'TerritoryLookup',
                  id: `/territory_lookups/${SIRET}`,
                  siren: '200071165',
                  name: 'La Roche-sur-Yon Agglomération',
                  type: 'CA',
                  population: 96512,
                },
              },
            })
          } else {
            const input = operation.variables.input as {
              organizationKind: string
            }
            observer.next({
              data: {
                updateOrganizationKindNetwork: {
                  __typename: 'updateOrganizationKindNetworkPayload',
                  network: {
                    __typename: 'Network',
                    ...NONE,
                    id: NETWORK_ID,
                    organizationKind:
                      input.organizationKind === 'company'
                        ? 'Company'
                        : 'LocalAuthority',
                    communitiesPopulation: null,
                    billablePopulation: null,
                    billablePopulationFromCommunities: false,
                  },
                },
              },
            })
          }
          observer.complete()
        })
    ),
  })

let sent: Sent[]
let onDone: Mock<() => void>

const show = (network: NetworkOrganizationKindData) =>
  render(
    <ApolloProvider client={apiClient(sent)}>
      <ChakraProvider value={defaultSystem}>
        <NetworkOrganizationKindForm
          networkId={NETWORK_ID}
          network={network}
          cancellable={network.organizationKind != null}
          onDone={onDone}
        />
      </ChakraProvider>
    </ApolloProvider>
  )

const mutations = () =>
  sent.filter((s) => s.operationName === 'UpdateNetworkOrganizationKind')

const choose = (key: string) =>
  userEvent.click(
    screen.getByRole('radio', {
      name: `networks.edit.organizationKind.kinds.${key}.label`,
    })
  )

const save = () =>
  fireEvent.click(
    screen.getByRole('button', {
      name: 'networks.edit.organizationKind.actions.save',
    })
  )

beforeEach(() => {
  sent = []
  onDone = vi.fn<() => void>()
})

describe('NetworkOrganizationKindForm', () => {
  it('waits for a choice, then sends the raw kind', async () => {
    show(NONE)

    expect(
      screen.getByRole('button', {
        name: 'networks.edit.organizationKind.actions.save',
      })
    ).toBeDisabled()
    expect(
      screen.queryByRole('button', { name: 'global:cancel' })
    ).not.toBeInTheDocument()

    await choose('company')
    save()

    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(mutations()).toHaveLength(1)
    expect(mutations()[0].variables.input).toEqual({
      id: NETWORK_ID,
      organizationKind: 'company',
    })
  })

  it('asks for the SIRET with a local authority and sends both together', async () => {
    show(NONE)

    await choose('localAuthority')
    save()

    expect(
      await screen.findByText('networks.edit.territory.siretRequired')
    ).toBeInTheDocument()
    expect(mutations()).toHaveLength(0)

    fireEvent.change(screen.getByPlaceholderText('territory.search.placeholder'), {
      target: { value: SIRET },
    })
    expect(
      await screen.findByText('La Roche-sur-Yon Agglomération')
    ).toBeInTheDocument()
    await waitFor(() =>
      expect(
        screen.getByRole('button', {
          name: 'networks.edit.organizationKind.actions.save',
        })
      ).toBeEnabled()
    )
    save()

    await waitFor(() => expect(onDone).toHaveBeenCalled())
    expect(mutations()[0].variables.input).toEqual({
      id: NETWORK_ID,
      organizationKind: 'local_authority',
      siret: SIRET,
    })
  })

  it('warns that leaving the local authority removes the territory', async () => {
    show(LOCAL_AUTHORITY)

    expect(
      screen.queryByText(
        'networks.edit.organizationKind.change.territoryRemoved.title'
      )
    ).not.toBeInTheDocument()

    await choose('association')

    expect(
      screen.getByText(
        'networks.edit.organizationKind.change.territoryRemoved.title'
      )
    ).toBeInTheDocument()
    expect(screen.queryByText('territory.siret.label')).not.toBeInTheDocument()
  })

  it('warns that another kind changes the price', async () => {
    show({ ...NONE, organizationKind: NetworkOrganizationKind.Company })

    await choose('association')

    expect(
      screen.getByText('networks.edit.organizationKind.change.priceChanges')
    ).toBeInTheDocument()
  })

  it('closes without a call when the kind did not change', () => {
    show({ ...NONE, organizationKind: NetworkOrganizationKind.Company })

    save()

    expect(onDone).toHaveBeenCalled()
    expect(mutations()).toHaveLength(0)
  })
})
