import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { COMMUNO_CONTEXT_IRI_HEADER } from '@/auth/contextRequestHeader'
import { GraphqlContextIriOverrideProvider } from '@/contexts/GraphqlContextIriOverrideContext'
import type { SearchAlertFragment } from '@/graphql/api/generated'
import { render } from '@/test-utils'

import { CreateAlertFromSearch } from '../CreateAlertFromSearch'
import { isSameSavedSearch } from '../savedSearchCriteria'
import type { SavedSearchDraft } from '../useSavedSearchDraft'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}(${Object.values(options).join(',')})` : key,
  }),
}))

vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn(), captureException: vi.fn() }),
}))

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
    })),
  })
})

/** Lets the saved searches query answer (the link answers in the same task). */
const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

/** "barnum", free, furniture, for myself. */
const draft: SavedSearchDraft = {
  criteria: { q: 'barnum', cat: ['mobilier'], free: true },
  criteriaJson: '{"q":"barnum","cat":["mobilier"],"free":true}',
  contextIri: null,
  recap: ['barnum', 'Mobilier', 'Gratuit'],
  defaultName: 'barnum · Mobilier · Gratuit',
  filterCount: 3,
}

const savedSearch = (
  overrides: Partial<SearchAlertFragment>
): SearchAlertFragment =>
  ({
    __typename: 'MaterialSearchAlert',
    _id: 'abc',
    id: '/material_search_alerts/abc',
    name: 'barnum',
    criteriaJson: '{"q":"barnum"}',
    contextIri: null,
    alertEnabled: true,
    lastNotifiedAt: null,
    searchUrlQuery: 'q=barnum&for=me',
    createdAt: '2026-10-19T10:00:00+00:00',
    ...overrides,
  }) as SearchAlertFragment

/** Context header of each request the client received (undefined: none of its own). */
let sentHeaders: Array<string | undefined> = []

/** A client answering the member's saved searches with `alerts`. */
const clientWith = (alerts: SearchAlertFragment[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          sentHeaders.push(
            operation.getContext().headers?.[COMMUNO_CONTEXT_IRI_HEADER]
          )
          observer.next({
            data: {
              materialSearchAlerts: {
                __typename: 'MaterialSearchAlertCursorConnection',
                edges: alerts.map((node) => ({
                  __typename: 'MaterialSearchAlertEdge',
                  node,
                })),
              },
            },
          })
          observer.complete()
        })
    ),
  })

const renderCard = (
  alerts: SearchAlertFragment[],
  existing?: SearchAlertFragment
) =>
  render(
    <ApolloProvider client={clientWith(alerts)}>
      <CreateAlertFromSearch draft={draft} existing={existing} />
    </ApolloProvider>
  )

describe('isSameSavedSearch', () => {
  it('compares the criteria in their canonical form, and the context', () => {
    const same = {
      criteriaJson: '{"free":true,"cat":["mobilier"],"q":" barnum "}',
      contextIri: null,
    }
    expect(isSameSavedSearch(same, draft)).toBe(true)
    expect(
      isSameSavedSearch({ ...same, contextIri: '/circles/lvc' }, draft)
    ).toBe(false)
    expect(isSameSavedSearch({ criteriaJson: '{"q":"barnum"}' }, draft)).toBe(
      false
    )
  })
})

describe('CreateAlertFromSearch', () => {
  it('says the search is saved when a saved search has its criteria, whatever its name', async () => {
    renderCard([
      savedSearch({
        name: 'barnum · Mobilier · Gratuit',
        criteriaJson: draft.criteriaJson,
      }),
    ])

    expect(
      await screen.findByText('pooling.search.v2.alert.created.title')
    ).toBeInTheDocument()
  })

  it('still offers the alert when only the name matches the words', async () => {
    // The former alert on "barnum" alone does not cover "free" and "furniture".
    const byName = savedSearch({ name: 'barnum' })
    renderCard([byName], byName)

    expect(
      await screen.findByText('pooling.search.v2.alert.title')
    ).toBeInTheDocument()
    await settle()
    expect(
      screen.getByText('pooling.search.v2.alert.title')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('pooling.search.v2.alert.created.title')
    ).toBeNull()
  })

  it('still offers the alert when the same criteria are saved for another context', async () => {
    renderCard([
      savedSearch({
        criteriaJson: draft.criteriaJson,
        contextIri: '/circles/lvc',
      }),
    ])

    expect(
      await screen.findByText('pooling.search.v2.alert.title')
    ).toBeInTheDocument()
    await settle()
    expect(
      screen.getByText('pooling.search.v2.alert.title')
    ).toBeInTheDocument()
    expect(
      screen.queryByText('pooling.search.v2.alert.created.title')
    ).toBeNull()
  })

  it('lists the saved searches with no context header of its own', async () => {
    // Alerts are their owner's whatever the context: the request leaves the header to the
    // Apollo middleware, even under a per-request override.
    sentHeaders = []
    render(
      <ApolloProvider client={clientWith([])}>
        <GraphqlContextIriOverrideProvider contextIri="/circles/lvc">
          <CreateAlertFromSearch draft={draft} />
        </GraphqlContextIriOverrideProvider>
      </ApolloProvider>
    )

    expect(
      await screen.findByText('pooling.search.v2.alert.title')
    ).toBeInTheDocument()
    await settle()
    expect(sentHeaders).toEqual([undefined])
  })
})
