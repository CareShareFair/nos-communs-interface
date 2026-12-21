import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { parse } from 'graphql'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { devGraphqlLink } from './devGraphqlLink'

// Parsed rather than `gql`-tagged: codegen validates every tagged document against the real
// schema, and this one only ever meets the fake terminal link below.
const query = parse('query devGraphqlLinkProbe { ok }')

const run = (terminal: ApolloLink) =>
  new Promise((resolve, reject) => {
    const client = new ApolloClient({
      link: ApolloLink.empty(),
      cache: new InMemoryCache(),
    })

    ApolloLink.execute(
      devGraphqlLink!.concat(terminal),
      { query },
      { client }
    ).subscribe({ next: resolve, error: reject })
  })

// Plain HTTP on any host but localhost is not a secure context, and the browser leaves
// crypto.randomUUID undefined there — which is how a dedicated space opened on
// `vega.espaces.local:3000` sees it. The trace is a dev convenience; the result it wraps is not.
describe('devGraphqlLink outside a secure context', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis.crypto, 'randomUUID', {
      value: undefined,
      configurable: true,
    })
  })

  afterEach(() => {
    Reflect.deleteProperty(globalThis.crypto, 'randomUUID')
  })

  it('still hands the result over', async () => {
    const terminal = new ApolloLink(
      () =>
        new Observable((observer) => {
          observer.next({ data: { ok: true } })
          observer.complete()
        })
    )

    await expect(run(terminal)).resolves.toEqual({ data: { ok: true } })
  })

  it('still hands the original error over', async () => {
    const failure = new Error('network down')
    const terminal = new ApolloLink(
      () => new Observable((observer) => observer.error(failure))
    )

    await expect(run(terminal)).rejects.toBe(failure)
  })
})
