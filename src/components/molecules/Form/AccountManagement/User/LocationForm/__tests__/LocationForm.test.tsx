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
vi.mock('react-toastify', () => ({ toast: { success: vi.fn() } }))
// The address search and its map are tested on their own; here nothing is picked.
vi.mock('@/components/atoms/Form/AddressSearch/AddressSearch', () => ({
  AddressSearch: () => null,
}))

import { LocationForm } from '../LocationForm'

const USER = {
  __typename: 'User' as const,
  id: '/users/exemple',
  latitude: 45.76,
  longitude: 4.83,
  streetAddress: '27 Traverse de l’Exemple',
  city: 'Exempleville',
  postalCode: '12345',
  country: 'France',
}

const recordingClient = (sent: Record<string, unknown>[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      sent.push(operation.variables.input as Record<string, unknown>)

      return new Observable((observer) => {
        observer.next({
          data: {
            updateUser: {
              __typename: 'updateUserPayload',
              user: { ...USER, location: null },
            },
          },
        })
        observer.complete()
      })
    }),
  })

describe('LocationForm (Nos Communs)', () => {
  it('shows the town and postcode saved, and keeps them when saved again', async () => {
    const sent: Record<string, unknown>[] = []
    render(
      <ApolloProvider client={recordingClient(sent)}>
        <ChakraProvider value={defaultSystem}>
          <LocationForm user={USER} />
        </ChakraProvider>
      </ApolloProvider>
    )

    expect(screen.getByText('27 Traverse de l’Exemple')).toBeTruthy()
    expect(screen.getByText('12345 Exempleville')).toBeTruthy()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'accountManagement.my.profile.location.edit',
      })
    )
    await userEvent.click(screen.getByRole('button', { name: 'global:save' }))

    await waitFor(() => expect(sent).toHaveLength(1))
    expect(sent[0]).toMatchObject({
      streetAddress: '27 Traverse de l’Exemple',
      city: 'Exempleville',
      postalCode: '12345',
      country: 'France',
    })
  })
})
