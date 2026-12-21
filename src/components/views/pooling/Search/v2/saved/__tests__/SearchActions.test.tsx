import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { SearchActions } from '../SearchActions'
import type { SavedSearchDraft } from '../useSavedSearchDraft'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options ? `${key}(${Object.values(options).join(',')})` : key,
  }),
}))

const captureEvent = vi.fn()
const captureException = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent, captureException }),
}))

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('react-toastify', () => ({ toast }))

const draft: SavedSearchDraft = {
  criteria: { q: 'chaises', cat: ['mobilier'], qty: 40 },
  criteriaJson: '{"q":"chaises","cat":["mobilier"],"qty":40}',
  contextIri: '/circles/lvc',
  recap: ['chaises', 'pour Lyon Vélo Club', '× 40', 'Mobilier'],
  defaultName: 'chaises · pour Lyon Vélo Club · × 40',
  filterCount: 3,
}

type Sent = { operation: string; variables: Record<string, unknown> }

/** A client that records each request and answers the save with the alert it was given. */
const recordingClient = (sent: Sent[], fail = false) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          sent.push({
            operation: operation.operationName ?? '',
            variables: operation.variables,
          })
          if (fail) {
            observer.error(new Error('Network down'))

            return
          }
          const { name, criteriaJson, contextIri, alertEnabled } =
            operation.variables
          observer.next({
            data: {
              createMaterialSearchAlert: {
                __typename: 'createMaterialSearchAlertPayload',
                materialSearchAlert: {
                  __typename: 'MaterialSearchAlert',
                  _id: 'abc',
                  id: '/material_search_alerts/abc',
                  name,
                  criteriaJson,
                  contextIri,
                  alertEnabled,
                  lastNotifiedAt: null,
                  searchUrlQuery: 'q=chaises&for=lvc&cat=mobilier&qty=40',
                  createdAt: '2026-10-19T10:00:00+00:00',
                },
              },
            },
          })
          observer.complete()
        })
    ),
  })

const renderActions = (client: ApolloClient) =>
  render(
    <ApolloProvider client={client}>
      <SearchActions draft={draft} />
    </ApolloProvider>
  )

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
  // jsdom has neither: the popover measures its anchor, user-event focuses with pointer events.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  if (typeof window.PointerEvent !== 'function') {
    vi.stubGlobal('PointerEvent', MouseEvent)
  }
})

beforeEach(() => {
  captureEvent.mockReset()
  captureException.mockReset()
  toast.success.mockReset()
  toast.error.mockReset()
})

describe('Save this search', () => {
  it('proposes a name from the chips, recaps the criteria and saves them with the alert', async () => {
    const sent: Sent[] = []
    renderActions(recordingClient(sent))

    await userEvent.click(
      screen.getByRole('button', { name: /pooling.search.v2.save.button/ })
    )
    const dialog = await screen.findByRole('dialog')
    const name = within(dialog).getByRole('textbox', {
      name: /pooling.search.v2.save.name.label/,
    })
    expect(name).toHaveValue('chaises · pour Lyon Vélo Club · × 40')
    const recap = within(dialog).getByRole('list', {
      name: 'pooling.search.v2.save.recap.title',
    })
    expect(
      within(recap)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual(draft.recap)

    await userEvent.clear(name)
    await userEvent.type(name, '  Chaises fête de quartier ')
    await userEvent.click(
      within(dialog).getByRole('checkbox', {
        name: /pooling.search.v2.save.alert.label/,
      })
    )
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'pooling.search.v2.save.submit',
      })
    )

    await waitFor(() => expect(toast.success).toHaveBeenCalled())
    expect(sent).toEqual([
      {
        operation: 'CreateSavedSearch',
        variables: {
          name: 'Chaises fête de quartier',
          criteriaJson: '{"q":"chaises","cat":["mobilier"],"qty":40}',
          contextIri: '/circles/lvc',
          alertEnabled: true,
        },
      },
    ])
    expect(toast.success).toHaveBeenCalledWith(
      'toasts:pooling.search.v2.save.success'
    )
    expect(captureEvent).toHaveBeenCalledWith('search_saved', {
      alert_enabled: true,
      filter_count: 3,
      source: 'toolbar',
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('requires a name', async () => {
    const sent: Sent[] = []
    renderActions(recordingClient(sent))

    await userEvent.click(
      screen.getByRole('button', { name: /pooling.search.v2.save.button/ })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.clear(within(dialog).getByRole('textbox'))
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'pooling.search.v2.save.submit',
      })
    )

    expect(
      await within(dialog).findByText('pooling.search.v2.save.name.required')
    ).toBeInTheDocument()
    expect(sent).toEqual([])
  })

  it('says so and keeps the dialog open when the API refuses', async () => {
    const sent: Sent[] = []
    renderActions(recordingClient(sent, true))

    await userEvent.click(
      screen.getByRole('button', { name: /pooling.search.v2.save.button/ })
    )
    const dialog = await screen.findByRole('dialog')
    await userEvent.click(
      within(dialog).getByRole('button', {
        name: 'pooling.search.v2.save.submit',
      })
    )

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'toasts:pooling.search.v2.save.error'
      )
    )
    expect(captureEvent).not.toHaveBeenCalledWith(
      'search_saved',
      expect.anything()
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})

describe('Share this search', () => {
  it('is the secondary action of the save split button, then shows the current URL and copies it', async () => {
    const user = userEvent.setup()
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockResolvedValue(undefined)
    window.history.replaceState(null, '', '/pooling?q=chaises&for=lvc')
    renderActions(recordingClient([]))

    // No share button of its own: it sits in the menu of the save split button.
    expect(
      screen.queryByRole('button', { name: /pooling.search.v2.share/ })
    ).toBeNull()
    const more = screen.getByRole('button', {
      name: 'pooling.search.v2.save.more',
    })
    expect(more).toHaveAttribute('aria-haspopup', 'menu')
    await user.click(more)
    const item = await screen.findByRole('menuitem', {
      name: 'pooling.search.v2.share.title',
    })
    // Picked from the keyboard: jsdom's stand-in pointer events carry no pointer type, so
    // the menu would not highlight the item under the mouse.
    await user.keyboard('{ArrowDown}')
    await waitFor(() => expect(item).toHaveAttribute('data-highlighted'))
    await user.keyboard('{Enter}')

    const url = await screen.findByRole('textbox', {
      name: 'pooling.search.v2.share.url',
    })
    expect(url).toHaveValue(
      `${window.location.origin}/pooling?q=chaises&for=lvc`
    )

    await user.click(
      screen.getByRole('button', { name: 'global:clipboard.copy' })
    )

    expect(writeText).toHaveBeenCalledWith(
      `${window.location.origin}/pooling?q=chaises&for=lvc`
    )
    expect(toast.success).toHaveBeenCalledWith(
      'toasts:pooling.search.v2.share.copied'
    )
    expect(captureEvent).toHaveBeenCalledWith('search_shared', {
      filter_count: 3,
    })
  })

  it('opens from the keyboard', async () => {
    const user = userEvent.setup()
    renderActions(recordingClient([]))

    screen.getByRole('button', { name: 'pooling.search.v2.save.more' }).focus()
    await user.keyboard('{Enter}')
    const item = await screen.findByRole('menuitem', {
      name: 'pooling.search.v2.share.title',
    })
    await waitFor(() => expect(item).toHaveAttribute('data-highlighted'))
    await user.keyboard('{Enter}')

    // The focus return to the menu trigger is covered end to end (jsdom has no layout).
    expect(
      await screen.findByRole('textbox', {
        name: 'pooling.search.v2.share.url',
      })
    ).toBeInTheDocument()
  })
})
