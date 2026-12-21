import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import {
  MaterialLinkContext,
  type MaterialLinkCriteria,
  NO_LINK_CRITERIA,
} from '../../materialLink'
import { useTrackedSearchParams } from '../../useTrackedSearchParams'
import { SearchPreviewDrawer } from '../SearchPreviewDrawer'
import { useSearchPreview } from '../useSearchPreview'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options
        ? `${key}(${Object.entries(options)
            .map(([name, value]) => `${name}=${value}`)
            .join(',')})`
        : key,
  }),
}))

const captureEvent = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent }),
}))

vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({ user: { id: '/users/camille', slug: 'camille' } }),
}))

// The global context differs from "for whom" below: the preview bypasses Apollo's cache.
vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({ contextIri: '/circles/other' }),
}))

const LVC = '/circles/lvc'

type Rights = { actions: string[]; mainOwner: string; coOwners?: string[] }

const material = ({ actions, mainOwner, coOwners = [] }: Rights) => ({
  __typename: 'Material',
  id: '/materials/chaise-pliante',
  slug: 'chaise-pliante',
  name: 'Chaise pliante',
  brand: 'Lafuma',
  model: null,
  status: 'published',
  userActionAvailables: actions,
  mainOwnership: { ownerIRI: mainOwner },
  ownerships: [mainOwner, ...coOwners].map((ownerIRI) => ({ ownerIRI })),
  mainOwnershipCircle: {
    name: 'Grand Lyon Événements',
    city: 'Villeurbanne',
    slug: 'gle',
  },
  mainOwnershipUser: null,
  images: { edges: [] },
  bestPriceForUser: { priceInEuros: 0 },
  instanceManagementEnabled: true,
  stockOnlyMode: false,
  instances: { totalCount: 24, edges: [] },
  bookings: { edges: [] },
  userPricingPeriods: '[]',
  variantAxes: null,
  bookableVariantValueIds: null,
  reference: null,
  customFields: null,
  category: { id: '/categories/chaises', name: 'Chaises' },
  distance: null,
})

let rights: Rights
let headers: unknown[]

const reply = (data: unknown) =>
  new Observable<any>((observer) => {
    observer.next({ data })
    observer.complete()
  })

const Harness = ({
  forCircleName,
  linkCriteria,
}: {
  forCircleName: string | null
  linkCriteria: MaterialLinkCriteria
}) => {
  const [state, updateSearch] = useTrackedSearchParams()
  const preview = useSearchPreview(state.preview, updateSearch)

  return (
    <MaterialLinkContext.Provider value={linkCriteria}>
      <button
        type="button"
        onClick={(event) =>
          preview.open('chaise-pliante', event.currentTarget, 3)
        }
      >
        result row
      </button>
      <SearchPreviewDrawer
        preview={preview}
        requestContextIri={LVC}
        forCircleName={forCircleName}
        isMobile={false}
      />
    </MaterialLinkContext.Provider>
  )
}

const renderPreview = (
  search: string,
  {
    forCircleName = 'Lyon Vélo Club' as string | null,
    linkCriteria = NO_LINK_CRITERIA,
  } = {}
) => {
  const onUrlUpdate = vi.fn()
  const client = new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      headers.push(operation.getContext().headers?.['X-Communo-Context-Iri'])
      if (operation.operationName === 'searchPreviewPickup') {
        return reply({
          material: {
            __typename: 'Material',
            id: '/materials/chaise-pliante',
            instances: {
              edges: [
                {
                  node: {
                    id: '/material_instances/1',
                    address: '12 rue du Stade',
                    postalCode: '69100',
                    city: 'Villeurbanne',
                  },
                },
              ],
            },
          },
        })
      }
      return reply({ material: material(rights) })
    }),
  })

  render(
    <ApolloProvider client={client}>
      <NuqsTestingAdapter searchParams={search} onUrlUpdate={onUrlUpdate}>
        <Harness forCircleName={forCircleName} linkCriteria={linkCriteria} />
      </NuqsTestingAdapter>
    </ApolloProvider>
  )

  return { onUrlUpdate }
}

const lastUrl = (onUrlUpdate: ReturnType<typeof vi.fn>) =>
  onUrlUpdate.mock.calls.at(-1)?.[0] as UrlUpdateEvent

beforeAll(() => {
  // next-themes (color mode of the app Provider) reads it; jsdom has none.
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
  headers = []
  captureEvent.mockClear()
  rights = { actions: ['borrow'], mainOwner: '/users/marion' }
})

describe('Search preview', () => {
  it('opens from the URL in the global context, overriding no header (COM-269)', async () => {
    renderPreview('?q=chaise&preview=chaise-pliante')

    const dialog = await screen.findByRole('dialog', { name: 'Chaise pliante' })
    expect(headers).toEqual([undefined, undefined])
    expect(captureEvent).toHaveBeenCalledWith('search_preview_opened', {
      source: 'url',
    })
    expect(
      within(dialog).getByText(
        'pooling.search.v2.preview.price.forCircle(name=Lyon Vélo Club)'
      )
    ).toBeInTheDocument()
    // The pickup places are no section of their own any more: the header's pill tells them.
    expect(
      within(dialog).queryByText('12 rue du Stade, 69100')
    ).not.toBeInTheDocument()
    expect(
      within(dialog).getByRole('link', {
        name: 'pooling.search.v2.preview.fullPage',
      })
    ).toHaveAttribute('href', '/pooling/chaise-pliante')
  })

  it('closes in place by removing `preview` from the URL', async () => {
    const { onUrlUpdate } = renderPreview('?q=chaise&preview=chaise-pliante')
    const dialog = await screen.findByRole('dialog', { name: 'Chaise pliante' })

    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'pooling.search.v2.preview.close',
      })
    )

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    const update = lastUrl(onUrlUpdate)
    expect(update.searchParams.get('preview')).toBeNull()
    expect(update.searchParams.get('q')).toBe('chaise')
    expect(update.options.history).toBe('replace')
  })

  it('closes on Escape', async () => {
    const { onUrlUpdate } = renderPreview('?preview=chaise-pliante')
    await screen.findByRole('dialog', { name: 'Chaise pliante' })

    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(lastUrl(onUrlUpdate)?.searchParams.get('preview')).toBeNull()
    )
  })

  it('opens from a result with its own history entry, closed by going back', async () => {
    const { onUrlUpdate } = renderPreview('?q=chaise')
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {})

    await userEvent.click(screen.getByRole('button', { name: 'result row' }))

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    expect(lastUrl(onUrlUpdate).searchParams.get('preview')).toBe(
      'chaise-pliante'
    )
    expect(lastUrl(onUrlUpdate).options.history).toBe('push')
    expect(captureEvent).toHaveBeenCalledWith('search_preview_opened', {
      source: 'card',
      position: 3,
    })

    const dialog = await screen.findByRole('dialog', { name: 'Chaise pliante' })
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'pooling.search.v2.preview.close',
      })
    )
    expect(back).toHaveBeenCalledTimes(1)
    back.mockRestore()
  })

  it.each<[string, Rights, string | null, string, string]>([
    [
      'books for the circle searched for',
      { actions: ['borrow'], mainOwner: '/users/marion' },
      'Lyon Vélo Club',
      'pooling.search.v2.preview.cta.bookFor(name=Lyon Vélo Club)',
      '/pooling/chaise-pliante?book=1',
    ],
    [
      'books for myself',
      { actions: ['borrow'], mainOwner: '/users/marion' },
      null,
      'pooling.search.v2.preview.cta.book',
      '/pooling/chaise-pliante?book=1',
    ],
    [
      'manages the circle material',
      { actions: ['edit', 'borrow'], mainOwner: LVC },
      'Lyon Vélo Club',
      'pooling.search.v2.preview.cta.manage',
      '/pooling/chaise-pliante',
    ],
    [
      'books as a co-owner',
      { actions: ['borrow'], mainOwner: '/circles/gle', coOwners: [LVC] },
      'Lyon Vélo Club',
      'pooling.search.v2.preview.cta.bookCoManaged',
      '/pooling/chaise-pliante?book=1',
    ],
  ])('%s', async (_name, materialRights, forCircleName, label, href) => {
    rights = materialRights
    renderPreview('?preview=chaise-pliante', { forCircleName })

    const dialog = await screen.findByRole('dialog', {
      name: 'Chaise pliante',
    })
    expect(within(dialog).getByRole('link', { name: label })).toHaveAttribute(
      'href',
      href
    )
  })

  it('opens the page on the booking step with the dates and the quantity searched for', async () => {
    renderPreview('?preview=chaise-pliante', {
      linkCriteria: { from: '2026-06-14', to: '2026-06-15', qty: 2 },
    })
    const dialog = await screen.findByRole('dialog', { name: 'Chaise pliante' })
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: /pooling\.search\.v2\.preview\.quantity\.title/,
      })
    )
    // The quantity is told, not picked: it is chosen when booking.
    expect(within(dialog).queryByRole('spinbutton')).toBeNull()

    await waitFor(() =>
      expect(
        within(dialog).getByRole('link', {
          name: 'pooling.search.v2.preview.cta.bookFor(name=Lyon Vélo Club)',
        })
      ).toHaveAttribute(
        'href',
        '/pooling/chaise-pliante?book=1&start=2026-06-14&end=2026-06-15&qty=2'
      )
    )
    expect(
      within(dialog).getByRole('link', {
        name: 'pooling.search.v2.preview.fullPage',
      })
    ).toHaveAttribute(
      'href',
      '/pooling/chaise-pliante?start=2026-06-14&end=2026-06-15&qty=2'
    )
  })

  it('opens its calendar on the month of the searched dates', async () => {
    renderPreview('?preview=chaise-pliante', {
      linkCriteria: { from: '2099-06-14', to: '2099-06-15', qty: 2 },
    })
    const dialog = await screen.findByRole('dialog', { name: 'Chaise pliante' })

    expect(within(dialog).getByText(/2099/)).toBeInTheDocument()
  })

  it('offers no booking when the context may not borrow', async () => {
    rights = { actions: [], mainOwner: '/users/marion' }
    renderPreview('?preview=chaise-pliante')

    const dialog = await screen.findByRole('dialog', { name: 'Chaise pliante' })
    expect(
      within(dialog).getByText('pooling.search.v2.preview.cta.unavailable')
    ).toBeInTheDocument()
  })
})
