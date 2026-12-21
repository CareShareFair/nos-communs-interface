import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import {
  act,
  renderHook,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { SearchAlertCard } from '@/components/molecules/Cards/SearchAlertCard/SearchAlertCard'
import type { SearchAlertFragment } from '@/graphql/api/generated'
import { render } from '@/test-utils'

import { useMyAlerts } from '../useMyAlerts'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}(${Object.values(options).join(',')})` : key,
  }),
}))

const captureEvent = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent, captureException: vi.fn() }),
}))

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('react-toastify', () => ({ toast }))

// Member of LVC: its name replaces the slug in the chips.
vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: '/users/camille',
      circleMemberships: {
        edges: [{ node: { circle: { slug: 'lvc', name: 'Lyon Vélo Club' } } }],
      },
    },
  }),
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

beforeEach(() => {
  captureEvent.mockReset()
  toast.success.mockReset()
  toast.error.mockReset()
})

const alert = (overrides: Partial<SearchAlertFragment> = {}) =>
  ({
    __typename: 'MaterialSearchAlert',
    _id: 'abc',
    id: '/material_search_alerts/abc',
    name: 'Chaises fête de quartier',
    criteriaJson: '{"q":"chaises","in":["c:lvc"],"qty":40,"free":true}',
    contextIri: '/circles/lvc',
    alertEnabled: true,
    lastNotifiedAt: null,
    searchUrlQuery: 'q=chaises&for=lvc&in=c%3Alvc&qty=40&free=1',
    createdAt: '2026-10-19T10:00:00+00:00',
    ...overrides,
  }) as SearchAlertFragment

describe('SearchAlertCard', () => {
  it('shows the criteria as chips and reopens the search', () => {
    render(<SearchAlertCard alert={alert()} onToggleAlert={vi.fn()} />)

    expect(
      screen.getByRole('heading', { name: 'Chaises fête de quartier' })
    ).toBeInTheDocument()
    const chips = screen.getByRole('list', {
      name: 'pooling.search.v2.save.recap.title',
    })
    expect(
      within(chips)
        .getAllByRole('listitem')
        .map((chip) => chip.textContent)
    ).toEqual([
      'chaises',
      'pooling.search.v2.save.recap.for(Lyon Vélo Club)',
      'Lyon Vélo Club',
      'pooling.search.v2.chips.qty(40)',
      'pooling.search.v2.chips.free',
    ])
    expect(
      screen.getByRole('link', { name: /pooling.my_alerts.item.reopen/ })
    ).toHaveAttribute('href', '/pooling?q=chaises&in=c:lvc&qty=40&free=1')
  })

  it('reopens a search saved for myself the same way, in the global context (COM-269)', () => {
    render(<SearchAlertCard alert={alert({ contextIri: undefined })} />)

    expect(
      screen.getByRole('link', { name: /pooling.my_alerts.item.reopen/ })
    ).toHaveAttribute('href', '/pooling?q=chaises&in=c:lvc&qty=40&free=1')
  })

  it('switches the alert off', async () => {
    const onToggleAlert = vi.fn()
    render(<SearchAlertCard alert={alert()} onToggleAlert={onToggleAlert} />)

    const toggle = screen.getByRole('checkbox', {
      name: /pooling.my_alerts.item.alert.label/,
    })
    expect(toggle).toBeChecked()
    await userEvent.click(toggle)

    expect(onToggleAlert).toHaveBeenCalledWith(
      '/material_search_alerts/abc',
      false
    )
  })

  it('says when it last alerted', () => {
    render(
      <SearchAlertCard
        alert={alert({ lastNotifiedAt: '2026-10-18T08:00:00+00:00' })}
      />
    )

    expect(
      screen.getByText(/^pooling.my_alerts.item.lastNotified\(/)
    ).toBeInTheDocument()
  })
})

type Sent = { operation: string; variables: Record<string, unknown> }

const client = (sent: Sent[]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          sent.push({
            operation: operation.operationName ?? '',
            variables: operation.variables,
          })
          if (operation.operationName === 'UpdateSavedSearchAlert') {
            observer.next({
              data: {
                updateMaterialSearchAlert: {
                  __typename: 'updateMaterialSearchAlertPayload',
                  materialSearchAlert: alert({
                    alertEnabled: operation.variables.alertEnabled as boolean,
                  }),
                },
              },
            })
          } else {
            observer.next({
              data: {
                materialSearchAlerts: {
                  __typename: 'MaterialSearchAlertCursorConnection',
                  totalCount: 1,
                  pageInfo: {
                    __typename: 'MaterialSearchAlertPageInfo',
                    startCursor: 'a',
                    endCursor: 'a',
                    hasNextPage: false,
                    hasPreviousPage: false,
                  },
                  edges: [
                    {
                      __typename: 'MaterialSearchAlertEdge',
                      cursor: 'a',
                      node: alert(),
                    },
                  ],
                },
              },
            })
          }
          observer.complete()
        })
    ),
  })

describe('useMyAlerts', () => {
  it('lists the saved searches and switches an alert with the update mutation', async () => {
    const sent: Sent[] = []
    const apollo = client(sent)
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ApolloProvider client={apollo}>{children}</ApolloProvider>
    )
    const { result } = renderHook(() => useMyAlerts(), { wrapper })

    await waitFor(() => expect(result.current.alerts).toHaveLength(1))
    await act(() =>
      result.current.onToggleAlert('/material_search_alerts/abc', false)
    )

    expect(sent.at(-1)).toEqual({
      operation: 'UpdateSavedSearchAlert',
      variables: { id: '/material_search_alerts/abc', alertEnabled: false },
    })
    expect(toast.success).toHaveBeenCalledWith(
      'toasts:pooling.my_alerts.index.actions.alert.disabled'
    )
    expect(captureEvent).toHaveBeenCalledWith('alert_toggled', {
      alert_id: '/material_search_alerts/abc',
      alert_enabled: false,
    })
    // The cache follows the mutation: the list shows the alert off.
    await waitFor(() =>
      expect(result.current.alerts[0].alertEnabled).toBe(false)
    )
  })
})
