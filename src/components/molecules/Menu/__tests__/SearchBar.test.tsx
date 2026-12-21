import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import {
  act,
  configure,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react'
import { NuqsTestingAdapter } from 'nuqs/adapters/testing'
import React from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { COMMUNO_CONTEXT_IRI_HEADER } from '@/auth/contextRequestHeader'
import { SearchProvider } from '@/contexts/Circles/SearchContext'
import { render } from '@/test-utils'

import { recentSearchesKey } from '../search/recentSearches'
import { SearchBar } from '../SearchBar'

// The suggestions wait for a typing pause, then render: under the CI's full-suite load that
// takes longer than the 1 s default of `waitFor`, so these assertions get more room.
configure({ asyncUtilTimeout: 5000 })

const navigate = vi.fn()
let pathname = '/pooling'

vi.mock('@/routing', () => ({
  useNavigate: () => navigate,
  useLocation: () => ({ pathname }),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
    i18n: { language: 'fr' },
  }),
}))

const env = vi.hoisted(() => ({
  flag: true,
  tenant: false,
  user: null as unknown,
  captureEvent: vi.fn(),
}))

vi.mock('@/auth/useAuth', () => ({ useAuth: () => ({ user: env.user }) }))
vi.mock('@/hooks/featureFlags', () => ({
  useNewSearchFeature: () => env.flag,
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: env.captureEvent }),
}))
vi.mock('@/config/env', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  isTenantHost: () => env.tenant,
}))
vi.mock('@chakra-ui/react', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useBreakpointValue: () => false,
}))

const camille = {
  id: '/users/camille',
  slug: 'camille',
  circleMemberships: {
    edges: [
      {
        node: {
          status: 'ok',
          permission: 'Administrator',
          circle: { slug: 'lvc', name: 'Lyon Vélo Club' },
        },
      },
      {
        node: {
          status: 'ok',
          permission: 'Member',
          circle: { slug: 'qcr', name: 'Quartier Croix-Rousse' },
        },
      },
    ],
  },
}

const groups = {
  categories: [
    {
      id: 'c1',
      slug: 'chaises',
      label: 'Chaises',
      path: ['Mobilier'],
      count: 7,
    },
  ],
  materials: [
    {
      iri: '/materials/chaise-pliante',
      slug: 'chaise-pliante',
      name: 'Chaise pliante',
      ownerLabel: 'Gétigné Collectif',
      distanceKm: 3.2,
      priceCents: 0,
      periodType: 'day',
      isFree: true,
    },
  ],
  circles: [
    {
      iri: '/circles/lvc',
      slug: 'lvc',
      name: 'Lyon Vélo Club',
      type: 'association',
    },
  ],
  networks: [{ iri: '/networks/vega', slug: 'vega', name: 'VEGA' }],
}

const saved = {
  __typename: 'MaterialSearchAlert',
  id: '/material_search_alerts/1',
  name: 'Chaises à Clisson',
  searchUrlQuery: 'q=chaises&cat=chaises%2Cmobilier&photos=1',
}

type Groups = typeof groups

type Request = {
  operationName: string
  variables: Record<string, unknown>
  header: unknown
  /** Answer the request (a suggestions request takes its groups). */
  answer: (answerGroups?: Groups) => void
}

let sent: Request[]
/** When true, requests wait for an explicit `answer` instead of answering at once. */
let hold: boolean

const dataFor = (operationName: string, answerGroups: Groups) =>
  operationName === 'NavSavedSearches'
    ? {
        materialSearchAlerts: {
          __typename: 'MaterialSearchAlertCursorConnection',
          edges: [{ __typename: 'MaterialSearchAlertEdge', node: saved }],
        },
      }
    : {
        materialSearchSuggestions: {
          __typename: 'SearchSuggestions',
          id: `/search_suggestions/${sent.length}`,
          groupsJson: JSON.stringify(answerGroups),
        },
      }

const renderSearchBar = (path: string, search = '') => {
  pathname = path
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          const operationName = operation.operationName ?? ''
          const request: Request = {
            operationName,
            variables: operation.variables,
            header:
              operation.getContext().headers?.[COMMUNO_CONTEXT_IRI_HEADER],
            answer: (answerGroups = groups) => {
              observer.next({ data: dataFor(operationName, answerGroups) })
              observer.complete()
            },
          }
          sent.push(request)
          if (!hold) {
            request.answer()
          }
        })
    ),
  })

  return render(
    <ApolloProvider client={client}>
      <NuqsTestingAdapter searchParams={search}>
        <SearchProvider>
          <SearchBar />
        </SearchProvider>
      </NuqsTestingAdapter>
    </ApolloProvider>
  )
}

const field = () =>
  screen.getByPlaceholderText(
    'pooling.index.search.placeholder'
  ) as HTMLInputElement

const submit = (terms: string) => {
  fireEvent.focus(field())
  fireEvent.change(field(), { target: { value: terms } })
  act(() => {
    fireEvent.submit(field().closest('form')!)
  })
}

const type = (terms: string) => {
  fireEvent.focus(field())
  fireEvent.change(field(), { target: { value: terms } })
}

const suggestionRequests = () =>
  sent.filter((request) => request.operationName === 'NavSearchSuggestions')

const options = () => within(screen.getByRole('listbox')).getAllByRole('option')

/**
 * Click the row named `name` (reopening the list first: picking a row closes it, and the
 * mocked navigation leaves the field where it is) and wait for the navigation to `url`.
 */
const pickAndExpect = async (name: RegExp, url: string) => {
  if (!screen.queryByRole('listbox')) {
    fireEvent.click(field())
  }
  fireEvent.click(await screen.findByRole('option', { name }))
  await waitFor(() => expect(navigate).toHaveBeenLastCalledWith(url))
  // Picking closes the list.
  await waitFor(() => expect(screen.queryByRole('listbox')).toBeNull())
}

describe('SearchBar', () => {
  beforeAll(() => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    })
    // jsdom has neither: the floating list measures itself and scrolls to the highlighted row.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    )
    Element.prototype.scrollIntoView = vi.fn()
  })

  beforeEach(() => {
    navigate.mockReset()
    env.captureEvent.mockReset()
    env.flag = true
    env.tenant = false
    env.user = camille
    sent = []
    hold = false
    window.localStorage.clear()
  })

  const setGlobalContext = (iri: string) =>
    window.localStorage.setItem('contextIri', iri)

  it('shows the term of the displayed search', () => {
    renderSearchBar('/pooling', 'q=sono+%26+lumi%C3%A8re&in=c:lvc')

    expect(field().value).toBe('sono & lumière')
  })

  it('stays empty outside the search page', () => {
    renderSearchBar('/materials/barnum', 'q=other')

    expect(field().value).toBe('')
  })

  it('encodes the term in the URL', () => {
    renderSearchBar('/')

    submit('a&b#c')

    expect(navigate).toHaveBeenCalledTimes(1)
    const url = navigate.mock.calls[0][0] as string
    expect(url).not.toContain('#')
    expect(new URL(url, 'https://communo.test').searchParams.get('q')).toBe(
      'a&b#c'
    )
  })

  it('keeps the scope of the current search, drops a legacy for and restarts at page 1', () => {
    renderSearchBar(
      '/pooling',
      'q=barnum&for=lvc&in=c:lvc&cat=mobilier&sort=price&view=map&page=3&free=1'
    )

    submit('chaises')

    expect(navigate).toHaveBeenCalledWith(
      '/pooling?q=chaises&in=c:lvc&cat=mobilier&sort=price&view=map'
    )
  })

  it('sends the term alone from another page', () => {
    renderSearchBar('/my/materials', 'in=c:lvc&page=2')

    submit('chaises')

    expect(navigate).toHaveBeenCalledWith('/pooling?q=chaises')
  })

  it('clears the term but keeps the context on reset', () => {
    renderSearchBar('/pooling', 'q=barnum&in=c:lvc&page=2')

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Reset' }))
    })

    expect(field().value).toBe('')
    expect(navigate).toHaveBeenCalledWith('/pooling?in=c:lvc')
  })

  it('remembers a submitted term as a recent search of the account', () => {
    renderSearchBar('/')

    submit('chaises')

    expect(
      JSON.parse(window.localStorage.getItem(recentSearchesKey(camille.id))!)
    ).toEqual(['chaises'])
  })

  describe('suggestions', () => {
    it('asks once the typing pauses, without the legacy `for` of the displayed search', async () => {
      renderSearchBar('/pooling', 'for=lvc')

      fireEvent.focus(field())
      for (const partial of ['c', 'ch', 'cha', 'chai']) {
        fireEvent.change(field(), { target: { value: partial } })
      }

      await waitFor(() => expect(suggestionRequests()).toHaveLength(1))
      // My materials are hidden, as on the page the suggestions lead to.
      expect(suggestionRequests()[0].variables).toEqual({
        q: 'chai',
        limit: 8,
        excludeMine: true,
      })
      expect(suggestionRequests()[0].header).toBeUndefined()
    })

    // Like the search page (COM-269), suggestions run in the menu's context: the Apollo
    // middleware sends it, the request itself carries no override.
    it.each(['/networks/vega', '/circles/lvc', '/circles/qcr'])(
      'sends no context header of its own when the global context is %s',
      async (iri) => {
        setGlobalContext(iri)
        renderSearchBar('/pooling', 'q=cha')

        type('chai')

        await waitFor(() => expect(suggestionRequests()).toHaveLength(1))
        expect(suggestionRequests()[0].header).toBeUndefined()
      }
    )

    it('lists the matches and the free text, keyboard first', async () => {
      renderSearchBar('/')

      type('chai')

      await waitFor(() => expect(options()).toHaveLength(5))
      const rows = options()
      expect(rows.map((row) => row.textContent)).toEqual([
        expect.stringContaining('Chaises'),
        expect.stringContaining('Chaise pliante'),
        expect.stringContaining('Lyon Vélo Club'),
        expect.stringContaining('VEGA'),
        expect.stringContaining('pooling.search.v2.suggestions.searchFor:chai'),
      ])
      expect(rows[0]).toHaveTextContent(
        'pooling.search.v2.suggestions.materials:7'
      )
      expect(rows[1]).toHaveTextContent('pooling.search.v2.result.free')
      expect(field()).toHaveAttribute('role', 'combobox')
      expect(field()).toHaveAttribute('aria-expanded', 'true')
      expect(field()).not.toHaveAttribute('aria-activedescendant')

      fireEvent.keyDown(field(), { key: 'ArrowDown' })
      await waitFor(() =>
        expect(field()).toHaveAttribute('aria-activedescendant', rows[0].id)
      )
      fireEvent.keyDown(field(), { key: 'ArrowDown' })
      await waitFor(() =>
        expect(field()).toHaveAttribute('aria-activedescendant', rows[1].id)
      )
      fireEvent.keyDown(field(), { key: 'ArrowUp' })
      await waitFor(() =>
        expect(field()).toHaveAttribute('aria-activedescendant', rows[0].id)
      )

      fireEvent.keyDown(field(), { key: 'Enter' })

      await waitFor(() =>
        expect(navigate).toHaveBeenCalledWith('/pooling?cat=chaises')
      )
      expect(env.captureEvent).toHaveBeenCalledWith(
        'search_suggestion_picked',
        { kind: 'category', position: 1, query_length: 4 }
      )
    })

    it('opens the quick preview of a material and the scope of a community', async () => {
      renderSearchBar('/pooling', 'q=cha&in=c:qcr')

      type('chai')
      await waitFor(() => expect(options()).toHaveLength(5))

      await pickAndExpect(
        /Chaise pliante/,
        '/pooling?q=chai&in=c:qcr&preview=chaise-pliante'
      )
      expect(field().value).toBe('chai')
      await pickAndExpect(/Lyon Vélo Club/, '/pooling?in=c:lvc')
    })

    it('empties the field once a category, community or network is picked', async () => {
      renderSearchBar('/')

      for (const [name, url] of [
        [/Chaises/, '/pooling?cat=chaises'],
        [/Lyon Vélo Club/, '/pooling?in=c:lvc'],
        [/VEGA/, '/pooling?in=n:vega'],
      ] as const) {
        type('chai')
        await waitFor(() => expect(options()).toHaveLength(5))
        await pickAndExpect(name, url)
        // The URL dropped the typed text: so does the field.
        expect(field().value).toBe('')
      }
    })

    it('closes on Escape and submits the free text on Enter without a highlighted row', async () => {
      renderSearchBar('/')

      type('chai')
      await waitFor(() => expect(options()).toHaveLength(5))

      fireEvent.keyDown(field(), { key: 'Escape' })
      await waitFor(() =>
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
      )
      expect(field().value).toBe('chai')

      act(() => {
        fireEvent.submit(field().closest('form')!)
      })
      expect(navigate).toHaveBeenCalledWith('/pooling?q=chai')
    })

    it('drops the answer of an older text', async () => {
      hold = true
      renderSearchBar('/')

      type('cha')
      await waitFor(() => expect(suggestionRequests()).toHaveLength(1))
      fireEvent.change(field(), { target: { value: 'chai' } })
      await waitFor(() => expect(suggestionRequests()).toHaveLength(2))

      // The newest text answers first, then the stale request lands.
      act(() => suggestionRequests()[1].answer())
      await waitFor(() =>
        expect(screen.getByRole('option', { name: /Chaises/ })).toBeVisible()
      )
      act(() =>
        suggestionRequests()[0].answer({
          ...groups,
          categories: [
            {
              id: 'c2',
              slug: 'charrettes',
              label: 'Charrettes',
              path: [],
              count: 1,
            },
          ],
        })
      )

      await waitFor(() => expect(options()).toHaveLength(5))
      expect(screen.queryByRole('option', { name: /Charrettes/ })).toBeNull()
      expect(screen.getByRole('option', { name: /Chaises/ })).toBeVisible()
    })

    it('never proposes a network on a dedicated space', async () => {
      env.tenant = true
      renderSearchBar('/')

      type('chai')

      await waitFor(() => expect(options()).toHaveLength(4))
      expect(screen.queryByRole('option', { name: /VEGA/ })).toBeNull()
      expect(
        screen.getByRole('option', { name: /Lyon Vélo Club/ })
      ).toBeVisible()
    })

    it('proposes the recent and saved searches of the account for an empty field', async () => {
      window.localStorage.setItem(
        recentSearchesKey(camille.id),
        JSON.stringify(['barnum', 'sono'])
      )
      window.localStorage.setItem(
        recentSearchesKey('/users/jean'),
        JSON.stringify(['tente'])
      )
      renderSearchBar('/')

      fireEvent.focus(field())
      fireEvent.click(field())

      await waitFor(() => expect(options()).toHaveLength(3))
      expect(options().map((row) => row.textContent)).toEqual([
        expect.stringContaining('barnum'),
        expect.stringContaining('sono'),
        expect.stringContaining('Chaises à Clisson'),
      ])
      expect(screen.queryByText(/tente/)).toBeNull()
      expect(suggestionRequests()).toHaveLength(0)

      await pickAndExpect(
        /Chaises à Clisson/,
        '/pooling?q=chaises&cat=chaises%2Cmobilier&photos=1'
      )
      await pickAndExpect(/sono/, '/pooling?q=sono')
      expect(
        JSON.parse(window.localStorage.getItem(recentSearchesKey(camille.id))!)
      ).toEqual(['sono', 'barnum'])
    })

    it('is a plain field without the flag', async () => {
      env.flag = false
      renderSearchBar('/')

      type('chai')
      await new Promise((resolve) => setTimeout(resolve, 350))

      expect(sent).toHaveLength(0)
      expect(screen.queryByRole('listbox')).toBeNull()

      act(() => {
        fireEvent.submit(field().closest('form')!)
      })
      expect(navigate).toHaveBeenCalledWith('/pooling?q=chai')
    })
  })
})
