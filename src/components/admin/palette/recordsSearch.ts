import type { ApolloClient } from '@apollo/client'

import {
  AdminPaletteSearchCirclesDocument,
  AdminPaletteSearchNetworksDocument,
  AdminPaletteSearchUsersDocument,
} from '@/graphql/api/generated'

/** Typing pauses this long before the records are searched. */
export const RECORDS_DEBOUNCE_MS = 200
/** Rows shown per kind of record. */
export const RECORDS_PER_ENTITY = 5
/** Shorter queries search nothing: every user matches one letter. */
export const RECORDS_MIN_QUERY = 2

export type RecordKind = 'user' | 'community' | 'network'

export interface FoundRecord {
  readonly kind: RecordKind
  readonly id: string
  readonly slug: string
  readonly label: string
  /** A second line: the e-mail of a user, the city of a community. */
  readonly detail?: string
}

/** Resolves after `ms`, or rejects as soon as `signal` aborts (a newer keystroke). */
export const abortableDelay = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason)
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true }
    )
  })

type Client = Pick<ApolloClient, 'query'>

const edgesOf = <Node>(
  connection:
    { edges?: ({ node?: Node | null } | null)[] | null } | null | undefined
): Node[] =>
  (connection?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []))

/**
 * Users, communities and networks whose name matches what the admin typed: the three existing
 * admin queries (`adminUsers(searchTerms)`, `adminCircles(searchTerms)`, `adminNetworks(name)`)
 * sent in parallel after a 200 ms pause, each cancelled by `signal` when a newer query starts.
 * A kind whose query fails is left out; the others still show.
 */
export async function searchRecords(
  client: Client,
  query: string,
  signal: AbortSignal,
  { debounceMs = RECORDS_DEBOUNCE_MS }: { debounceMs?: number } = {}
): Promise<FoundRecord[]> {
  const term = query.trim()
  if (term.length < RECORDS_MIN_QUERY) return []
  await abortableDelay(debounceMs, signal)

  const options = {
    fetchPolicy: 'network-only' as const,
    context: { fetchOptions: { signal } },
  }
  const first = RECORDS_PER_ENTITY
  const [users, circles, networks] = await Promise.allSettled([
    client.query({
      query: AdminPaletteSearchUsersDocument,
      variables: { searchTerms: term, first },
      ...options,
    }),
    client.query({
      query: AdminPaletteSearchCirclesDocument,
      variables: { searchTerms: term, first },
      ...options,
    }),
    client.query({
      query: AdminPaletteSearchNetworksDocument,
      variables: { name: term, first },
      ...options,
    }),
  ])
  if (signal.aborted) throw signal.reason

  const found: FoundRecord[] = []
  if (users.status === 'fulfilled') {
    for (const user of edgesOf(users.value.data?.adminUsers)) {
      const name = `${user.firstname ?? ''} ${user.lastname}`.trim()
      found.push({
        kind: 'user',
        id: user.id,
        slug: user.slug,
        label: name || user.email,
        detail: user.email,
      })
    }
  }
  if (circles.status === 'fulfilled') {
    for (const circle of edgesOf(circles.value.data?.adminCircles)) {
      found.push({
        kind: 'community',
        id: circle.id,
        slug: circle.slug,
        label: circle.name,
        detail: circle.city ?? undefined,
      })
    }
  }
  if (networks.status === 'fulfilled') {
    for (const network of edgesOf(networks.value.data?.adminNetworks)) {
      found.push({
        kind: 'network',
        id: network.id,
        slug: network.slug,
        label: network.name,
      })
    }
  }
  return found
}
