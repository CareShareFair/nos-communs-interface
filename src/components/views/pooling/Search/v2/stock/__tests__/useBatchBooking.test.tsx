import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { CombinationDialog } from '../CombinationDialog'
import { parseStockCombination } from '../stockCombination'
import { useBatchBooking } from '../useBatchBooking'
import { combinationJson } from './stockFixtures'

vi.mock('react-i18next', async () => {
  const { default: i18next } = await import('i18next')
  const { default: fr } = await import('@/translations/fr/messages.json')
  const { default: toasts } = await import('@/translations/fr/toasts.json')
  const i18n = i18next.createInstance()
  void i18n.init({
    lng: 'fr',
    ns: ['translation', 'toasts'],
    defaultNS: 'translation',
    resources: { fr: { translation: fr, toasts } },
    initAsync: false,
    showSupportNotice: false,
    interpolation: { escapeValue: false },
  })
  return { useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }) }
})

const toast = vi.hoisted(() =>
  Object.assign(vi.fn(), { error: vi.fn(), success: vi.fn(), warning: vi.fn() })
)
vi.mock('react-toastify', () => ({ toast }))

// One router for the whole test: a link of the report navigates through it.
const push = vi.hoisted(() => vi.fn())
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push,
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}))

const confetti = vi.hoisted(() => vi.fn())
vi.mock('@/utils/confetti/viewportConfetti', () => ({
  fireViewportConfettiNearToastStack: confetti,
}))

const captureEvent = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent, captureException: vi.fn() }),
}))

const VALID = { validatedAt: '2020-01-01', expiresAt: '2999-12-31' }
const auth = vi.hoisted(() => ({
  insurance: null as null | { validatedAt: string; expiresAt: string },
}))
vi.mock('@/auth/useAuth', () => ({
  useAuth: () => ({
    user: {
      id: '/users/camille',
      slug: 'camille',
      fullname: 'Camille Dupont',
      avatar: null,
      insuranceCertificateDocument: null,
      circleMemberships: {
        edges: [
          {
            node: {
              circle: {
                id: '/circles/lvc',
                slug: 'lvc',
                name: 'Lyon Vélo Club',
                logo: { id: '/media/lvc', contentUrl: '/media/images/lvc' },
                insuranceCertificateDocument: auth.insurance,
              },
            },
          },
        ],
      },
    },
  }),
}))

vi.mock('@/hooks/useContext', () => ({
  useContext: () => ({
    contextIri: '/circles/lvc',
    contextName: 'Lyon Vélo Club',
    contextSlug: 'lvc',
    isCircle: true,
    isNetwork: false,
    isUser: false,
  }),
}))

vi.mock('@/hooks/useContextualPath', () => ({
  useContextualPath: () => ({
    generateContextualPath: (
      key: string,
      params?: { uuid?: string; id?: string }
    ) =>
      key === 'bookingShow'
        ? `/c/lvc/bookings/${params?.uuid ?? params?.id}`
        : '/c/lvc/bookings/requests',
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

type Operation = { name: string; variables: Record<string, unknown> }
let operations: Operation[] = []

const MIXED_REPORT = JSON.stringify([
  {
    materialId: 'm-1',
    status: 'sent',
    bookingId: '/material_bookings/b-1',
    errorCode: null,
    errorMessage: null,
  },
  {
    materialId: 'm-2',
    status: 'sent',
    bookingId: '/material_bookings/b-2',
    errorCode: null,
    errorMessage: null,
  },
  {
    materialId: 'm-3',
    status: 'failed',
    bookingId: null,
    errorCode: 'validation_failed',
    errorMessage: 'La durée minimale de location est de 2 jours.',
  },
])

const ALL_SENT = JSON.stringify(
  (JSON.parse(MIXED_REPORT) as Array<Record<string, unknown>>).map(
    (line, index) => ({
      ...line,
      status: 'sent',
      bookingId: `/material_bookings/b-${index}`,
      errorCode: null,
      errorMessage: null,
    })
  )
)

const AXES = {
  __typename: 'MaterialVariantAxisCursorConnection',
  edges: [
    {
      __typename: 'MaterialVariantAxisEdge',
      node: {
        __typename: 'MaterialVariantAxis',
        id: '/material_variant_axes/a-1',
        name: 'Couleur',
        colorsEnabled: false,
        values: {
          __typename: 'MaterialVariantValueCursorConnection',
          edges: [
            {
              __typename: 'MaterialVariantValueEdge',
              node: {
                __typename: 'MaterialVariantValue',
                id: '/material_variant_values/v-rouge',
                label: 'Rouge',
                color: null,
              },
            },
          ],
        },
      },
    },
  ],
}

const client = ({
  report = MIXED_REPORT,
  refuse = false,
  insured = ['chaise-pliante'],
  /** The slugs of the materials booked as a composition of variants. */
  variants = [] as string[],
} = {}) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink(
      (operation) =>
        new Observable((observer) => {
          operations.push({
            name: operation.operationName ?? '',
            variables: operation.variables,
          })
          if (operation.operationName === 'SearchBatchLineMaterial') {
            const id = String(operation.variables.id)
            const slug = id.replace('/materials/', '')
            const withVariants = variants.includes(slug)
            observer.next({
              data: {
                material: {
                  __typename: 'Material',
                  id,
                  name:
                    slug === 'chaise-pliante' ? 'Chaise pliante bois' : 'Autre',
                  requireValidInsurance: insured.includes(slug),
                  instanceManagementEnabled: withVariants,
                  bookableVariantValueIds: withVariants ? ['v-rouge'] : [],
                  variantAxes: withVariants
                    ? AXES
                    : {
                        __typename: 'MaterialVariantAxisCursorConnection',
                        edges: [],
                      },
                  materialOptions: {
                    __typename: 'MaterialOptionSharedCursorConnection',
                    totalCount: 0,
                  },
                },
              },
            })
          } else if (
            operation.operationName === 'materialVariantAvailability'
          ) {
            observer.next({
              data: {
                materialMaterialVariantAvailability: {
                  __typename: 'MaterialVariantAvailability',
                  id: String(operation.variables.materialId),
                  combinationsJson: JSON.stringify([
                    {
                      valueIds: ['v-rouge'],
                      labels: ['Rouge'],
                      stock: 12,
                      available: 12,
                    },
                  ]),
                },
              },
            })
          } else if (refuse) {
            observer.next({
              errors: [{ message: 'A network cannot borrow.' }],
            })
          } else {
            const sent = (
              JSON.parse(report) as Array<{ status: string }>
            ).filter((line) => line.status === 'sent').length
            observer.next({
              data: {
                createBookingBatch: {
                  __typename: 'createBookingBatchPayload',
                  bookingBatch: {
                    __typename: 'BookingBatch',
                    id: '/booking_batches/x',
                    reportJson: report,
                    sentCount: sent,
                    failedCount: 3 - sent,
                  },
                },
              },
            })
          }
          observer.complete()
        })
    ),
  })

const onAllSent = vi.fn()
const onSheetClose = vi.fn()

const Harness = () => {
  const batch = useBatchBooking({ dated: true, onAllSent })

  return (
    <CombinationDialog
      open
      onClose={onSheetClose}
      isMobile={false}
      combination={parseStockCombination(combinationJson())!}
      origin={{ kind: 'circle', name: 'Lyon Vélo Club' }}
      linkCriteria={{ from: '2026-06-14', to: null, qty: 40 }}
      onCreateAlert={vi.fn()}
      batch={batch}
    />
  )
}

const renderFlow = (options: Parameters<typeof client>[0] = {}) =>
  render(
    <ApolloProvider client={client(options)}>
      <Harness />
    </ApolloProvider>
  )

const names = () => operations.map((operation) => operation.name)

/** "Book the 3 at once", then the confirmation, with a message. */
const confirm = async (message = 'Pour la fête de quartier') => {
  fireEvent.click(
    screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
  )
  const dialog = await screen.findByRole('dialog', {
    name: 'Confirmer 3 demandes au nom de Lyon Vélo Club',
  })
  fireEvent.change(
    within(dialog).getByRole('textbox', {
      name: 'Message commun (facultatif)',
    }),
    { target: { value: message } }
  )
  const send = within(dialog).getByRole('button', {
    name: 'Envoyer les 3 demandes',
  })
  // The materials are asked first: "Send" waits for their answer.
  await waitFor(() => expect(send).not.toHaveAttribute('aria-disabled'))
  fireEvent.click(send)
}

/** The toast of the requests sent, rendered as react-toastify would. */
const renderToast = () => {
  expect(toast).toHaveBeenCalledTimes(1)
  const [content, options] = toast.mock.calls[0] as [
    (props: { closeToast: () => void }) => ReactNode,
    Record<string, unknown>,
  ]
  expect(options).toMatchObject({ className: 'booking-success-toast' })
  const closeToast = vi.fn()
  render(<>{content({ closeToast })}</>)

  return { closeToast }
}

beforeEach(() => {
  operations = []
  auth.insurance = VALID
  captureEvent.mockClear()
  toast.mockClear()
  toast.error.mockClear()
  confetti.mockClear()
  onAllSent.mockClear()
  onSheetClose.mockClear()
  push.mockClear()
})

describe('Book the N at once', () => {
  it('confirms the requests in the name of the community: one summary line, micro-cards', async () => {
    renderFlow()

    fireEvent.click(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    )

    const dialog = await screen.findByRole('dialog', {
      name: 'Confirmer 3 demandes au nom de Lyon Vélo Club',
    })
    expect(dialog).toHaveAccessibleDescription(
      'Chaque destinataire reçoit sa propre demande : l’une peut aboutir sans les autres.'
    )
    expect(
      screen
        .getByTestId('batch-summary')
        .textContent?.replace(/[\u00a0\u202f]/g, ' ')
    ).toBe('14 juin · 40 unités · 3 demandes')
    const cards = within(
      within(dialog).getByRole('list', { name: 'Destinataires' })
    ).getAllByRole('listitem')
    expect(cards.map((card) => card.textContent)).toEqual([
      expect.stringContaining('Chaise enfant empilable'),
      expect.stringContaining('Chaise pliante bois'),
      expect.stringContaining('Chaise coque blanche'),
    ])
    expect(within(cards[1]).getByTestId('batch-line-count')).toHaveTextContent(
      '24'
    )
    // Back to the lines, nothing sent.
    fireEvent.click(within(dialog).getByRole('button', { name: 'Retour' }))
    expect(
      await screen.findByRole('dialog', { name: '40 unités en 3 retraits' })
    ).toBeInTheDocument()
    expect(names()).not.toContain('SearchCreateBookingBatch')
  })

  it('partial: the failed one listed with its reason, the requests sent piled in a toast once the report is left', async () => {
    renderFlow()
    await confirm()

    const dialog = await screen.findByRole('dialog', {
      name: '2 demandes envoyées sur 3',
    })
    // The materials were known from the confirmation: not asked again on "Send".
    expect(
      names().filter((name) => name === 'SearchBatchLineMaterial')
    ).toHaveLength(3)
    // A valid certificate: the materials are not asked again, the batch goes as is.
    expect(operations.at(-1)).toEqual({
      name: 'SearchCreateBookingBatch',
      variables: {
        linesJson: JSON.stringify([
          { materialId: 'm-1', quantity: 12 },
          { materialId: 'm-2', quantity: 24 },
          { materialId: 'm-3', quantity: 4 },
        ]),
        message: 'Pour la fête de quartier',
        startDate: '2026-06-14',
        endDate: '2026-06-14',
      },
    })
    expect(dialog).toHaveAccessibleDescription(
      'Les demandes envoyées restent valables : réservez les autres depuis leur fiche.'
    )
    // No "In your name" under the title, which says it: the sentence is said once.
    expect(dialog).not.toHaveTextContent('Au nom de Lyon Vélo Club.')

    const failed = within(
      within(dialog).getByRole('list', { name: 'Demandes en échec' })
    ).getAllByRole('listitem')
    expect(failed).toHaveLength(1)
    expect(failed[0]).toHaveTextContent(
      '4 × Chaise coque blanche · MJC Monplaisir — La durée minimale de location est de 2 jours.'
    )
    expect(
      within(failed[0]).getByRole('link', {
        name: 'Réserver manuellement : Chaise coque blanche',
      })
    ).toHaveAttribute(
      'href',
      '/pooling/chaise-coque?book=1&start=2026-06-14&qty=4'
    )
    expect(
      within(dialog).getByRole('link', {
        name: 'Voir les réservations de Lyon Vélo Club',
      })
    ).toHaveAttribute('href', '/c/lvc/bookings/requests')
    expect(onAllSent).not.toHaveBeenCalled()
    // The pile would cover the report: it waits for the report to be left.
    expect(toast).not.toHaveBeenCalled()
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Retour à la recherche' })
    )
    await waitFor(() => expect(toast).toHaveBeenCalledTimes(1))
    expect(
      screen.getByRole('dialog', { name: '40 unités en 3 retraits' })
    ).toBeInTheDocument()

    // The two requests sent: a pile of their cards, in the name of the community.
    const { closeToast } = renderToast()
    const stack = screen.getByTestId('batch-success')
    expect(stack).toHaveTextContent('2 demandes envoyées')
    expect(screen.getByTestId('batch-success-count')).toHaveTextContent('2')
    expect(
      within(stack).getByRole('link', { name: / — Chaise enfant empilable$/ })
    ).toHaveAttribute('href', '/c/lvc/bookings/b-1')
    expect(stack).toHaveTextContent('Lyon Vélo Club')
    await waitFor(() => expect(confetti).toHaveBeenCalledTimes(1))
    fireEvent.click(
      within(stack).getByRole('link', {
        name: 'Les retrouver dans les réservations de Lyon Vélo Club',
      })
    )
    expect(closeToast).toHaveBeenCalled()

    expect(toast.error).not.toHaveBeenCalled()
    expect(captureEvent).toHaveBeenCalledWith('search_batch_booked', {
      line_count: 3,
      success_count: 2,
      failure_count: 1,
    })
  })

  it.each([
    ['Voir les réservations de Lyon Vélo Club', '/c/lvc/bookings/requests'],
    [
      'Réserver manuellement : Chaise coque blanche',
      '/pooling/chaise-coque?book=1&start=2026-06-14&qty=4',
    ],
  ])(
    'a link of the report (%s) closes the sheet first, then opens its page',
    async (name, href) => {
      renderFlow()
      await confirm()
      const dialog = await screen.findByRole('dialog', {
        name: '2 demandes envoyées sur 3',
      })

      fireEvent.click(within(dialog).getByRole('link', { name }))
      // The sheet closes before the route changes: no pile over an open dialog.
      expect(onSheetClose).toHaveBeenCalledTimes(1)
      expect(push).not.toHaveBeenCalled()
      await waitFor(() => expect(push).toHaveBeenCalledWith(href))
      expect(toast).toHaveBeenCalledTimes(1)
    }
  )

  it('every request sent: the dialog closes, the pile of cards says it', async () => {
    renderFlow({ report: ALL_SENT })
    await confirm()

    await waitFor(() => expect(onAllSent).toHaveBeenCalledTimes(1))
    // Back on the lines for the next time the dialog opens.
    expect(
      screen.getByRole('dialog', { name: '40 unités en 3 retraits' })
    ).toBeInTheDocument()
    renderToast()
    expect(screen.getByTestId('batch-success')).toHaveTextContent(
      '3 demandes envoyées'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Voir les 3 demandes' }))
    expect(screen.getAllByRole('link', { name: / — Chaise / })).toHaveLength(3)
  })

  it('none sent: the failures listed, an error toast, no pile', async () => {
    const failed = (
      JSON.parse(MIXED_REPORT) as Array<Record<string, unknown>>
    ).map((line) => ({
      ...line,
      status: 'failed',
      bookingId: null,
      errorCode: 'already_requested',
      errorMessage: null,
    }))
    renderFlow({ report: JSON.stringify(failed) })
    await confirm()

    const dialog = await screen.findByRole('dialog', {
      name: 'Aucune des 3 demandes n’a pu être envoyée',
    })
    expect(
      within(
        within(dialog).getByRole('list', { name: 'Demandes en échec' })
      ).getAllByRole('listitem')
    ).toHaveLength(3)
    expect(dialog).toHaveTextContent(
      'une demande identique est déjà en cours sur ces dates.'
    )
    expect(
      within(dialog).queryByRole('link', { name: /Voir les réservations/ })
    ).not.toBeInTheDocument()
    // The report says it, as an alert: no toast over the dialog.
    expect(toast).not.toHaveBeenCalled()
    expect(toast.error).not.toHaveBeenCalled()
    expect(within(dialog).getByRole('alert')).toBeInTheDocument()
    expect(dialog).toHaveAccessibleDescription(
      /^14\sjuin · 40\sunités · 3\sdemandes$/
    )
    // Nothing was sent: leaving the report piles nothing.
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Retour à la recherche' })
    )
    await waitFor(() =>
      expect(
        screen.getByRole('dialog', { name: '40 unités en 3 retraits' })
      ).toBeInTheDocument()
    )
    expect(toast).not.toHaveBeenCalled()
  })

  it('stops at the insurance a material asks for and the community lacks', async () => {
    auth.insurance = null
    renderFlow()
    await confirm()

    const dialog = await screen.findByRole('dialog', {
      name: 'Attestation d’assurance requise',
    })
    expect(dialog).toHaveTextContent('Chaise pliante bois')
    expect(
      within(dialog).getByRole('link', {
        name: 'Ajouter ou gérer mon attestation',
      })
    ).toHaveAttribute('href', '/c/lvc/settings')
    // Each material was asked; nothing was sent.
    expect(names()).toContain('SearchBatchLineMaterial')
    expect(names()).not.toContain('SearchCreateBookingBatch')
    expect(captureEvent).not.toHaveBeenCalledWith(
      'search_batch_booked',
      expect.anything()
    )
  })

  it('sends the batch when no material asks for an insurance', async () => {
    auth.insurance = null
    renderFlow({ insured: [] })
    await confirm()

    expect(
      await screen.findByRole('dialog', { name: '2 demandes envoyées sur 3' })
    ).toBeInTheDocument()
    expect(operations.at(-1)?.name).toBe('SearchCreateBookingBatch')
  })

  it('keeps the confirmation when the whole batch is refused', async () => {
    renderFlow({ refuse: true })
    await confirm()

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        'Les demandes n’ont pas pu être envoyées. Réessayez.'
      )
    )
    expect(
      screen.getByRole('dialog', {
        name: 'Confirmer 3 demandes au nom de Lyon Vélo Club',
      })
    ).toBeInTheDocument()
    expect(toast).not.toHaveBeenCalled()
  })

  it('a material with variants: to complete in its panel before sending, then sent as a composition', async () => {
    renderFlow({ report: ALL_SENT, variants: ['chaise-enfant'] })
    fireEvent.click(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    )
    const dialog = await screen.findByRole('dialog', {
      name: 'Confirmer 3 demandes au nom de Lyon Vélo Club',
    })
    const card = await within(dialog).findByRole('button', {
      name: /Choisir les variantes de Chaise enfant empilable/,
    })
    expect(card).toHaveTextContent('À compléter')
    const send = within(dialog).getByRole('button', {
      name: 'Envoyer les 3 demandes',
    })
    expect(send).toHaveAttribute('aria-disabled', 'true')
    expect(send).toHaveAccessibleDescription(
      'Choisissez les variantes du matériel « À compléter » avant d’envoyer.'
    )
    fireEvent.click(send)
    expect(names()).not.toContain('SearchCreateBookingBatch')

    // The panel: the material page's composer, over the period of the batch.
    fireEvent.click(card)
    const panel = await screen.findByRole('dialog', {
      name: 'Variantes de Chaise enfant empilable',
    })
    expect(panel).toHaveAccessibleDescription(
      'Combien de chaque combinaison ? Le 14 juin (1 jour).'
    )
    const done = within(panel).getByRole('button', { name: 'Valider' })
    expect(done).toBeDisabled()
    const cell = await within(panel).findByRole('spinbutton', { name: /Rouge/ })
    fireEvent.change(cell, { target: { value: '5' } })
    await waitFor(() =>
      expect(screen.getByTestId('batch-line-total')).toHaveTextContent(
        '5 unités choisies'
      )
    )
    fireEvent.click(done)

    await waitFor(() =>
      expect(within(dialog).getByTestId('batch-summary')).toHaveTextContent(
        '33 unités · 3 demandes'
      )
    )
    expect(
      within(dialog).getByRole('button', {
        name: /Choisir les variantes de Chaise enfant empilable — 5 × Chaise enfant empilable · Quartier Croix-Rousse · Rouge ×5/,
      })
    ).toBeInTheDocument()
    // Complete: "Send" acts again (a new button, without its reason).
    const sendNow = within(dialog).getByRole('button', {
      name: 'Envoyer les 3 demandes',
    })
    expect(sendNow).not.toHaveAttribute('aria-disabled')
    fireEvent.click(sendNow)
    await waitFor(() => expect(onAllSent).toHaveBeenCalled())
    const batch = operations.find((o) => o.name === 'SearchCreateBookingBatch')
    expect(JSON.parse(String(batch?.variables.linesJson))[0]).toEqual({
      materialId: 'm-1',
      quantity: 5,
      variantLines: [{ valueIds: ['v-rouge'], quantity: 5 }],
    })
  })
})
