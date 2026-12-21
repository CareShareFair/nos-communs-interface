import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'
import { describe, expect, it } from 'vitest'

import { useTerritoryLookup } from '../useTerritoryLookup'

const FOUND_SIRET = '20007116500019'
const UNKNOWN_SIRET = '20007116500027'

/** Answers like the API: one SIRET known, another unknown (404); records what was asked. */
const directoryClient = (asked: string[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          const siret = operation.variables.siret as string
          asked.push(siret)
          observer.next(
            siret === FOUND_SIRET
              ? {
                  data: {
                    territoryLookup: {
                      __typename: 'TerritoryLookup',
                      id: `/territory_lookups/${siret}`,
                      siren: '200071165',
                      name: 'La Roche-sur-Yon Agglomération',
                      type: 'CA',
                      population: 96512,
                    },
                  },
                }
              : {
                  errors: [
                    { message: 'Unknown SIRET', extensions: { status: 404 } },
                  ],
                }
          )
          observer.complete()
        })
    ),
  })

const renderLookup = (initial: string, asked: string[]) => {
  const client = directoryClient(asked)
  return renderHook(({ digits }) => useTerritoryLookup(digits), {
    initialProps: { digits: initial },
    wrapper: ({ children }: { children: React.ReactNode }) => (
      <ApolloProvider client={client}>{children}</ApolloProvider>
    ),
  })
}

describe('useTerritoryLookup', () => {
  it('asks the directory for a complete, well-formed SIRET and shows what it found', async () => {
    const asked: string[] = []
    const { result } = renderLookup(FOUND_SIRET, asked)

    await waitFor(() => expect(result.current.status).toBe('found'))
    expect(result.current).toMatchObject({
      territory: { name: 'La Roche-sur-Yon Agglomération', population: 96512 },
    })
    expect(asked).toEqual([FOUND_SIRET])
  })

  it('says when the directory does not know the SIRET', async () => {
    const asked: string[] = []
    const { result } = renderLookup(UNKNOWN_SIRET, asked)

    await waitFor(() => expect(result.current.status).toBe('unknown'))
  })

  it('never asks about an incomplete or wrong number, and waits for the typing to stop', async () => {
    const asked: string[] = []
    const { result, rerender } = renderLookup('2000711', asked)
    expect(result.current).toEqual({ status: 'incomplete', digits: 7 })

    rerender({ digits: '20007116500018' })
    expect(result.current).toEqual({ status: 'invalid' })

    rerender({ digits: FOUND_SIRET })
    // Debounced: still loading right after the last keystroke.
    expect(result.current.status).toBe('loading')
    await waitFor(() => expect(result.current.status).toBe('found'))
    expect(asked).toEqual([FOUND_SIRET])
  })
})
