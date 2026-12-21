import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client'
import { ApolloProvider } from '@apollo/client/react'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { CombinationDialog, type StockOrigin } from '../CombinationDialog'
import { parseStockCombination } from '../stockCombination'
import type { BatchBooking } from '../useBatchBooking'
import { combinationJson, insufficientJson, tourJson } from './stockFixtures'

vi.mock('react-i18next', async () => {
  const { realI18n: make } = await import('./stockFixtures')
  const i18n = make('fr')
  return { useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }) }
})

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

// The sheet asks the materials of a batch only at its confirmation: nothing is queried here.
const client = new ApolloClient({
  cache: new InMemoryCache(),
  link: ApolloLink.empty(),
})

const plain = (text: string | null | undefined) =>
  text?.replace(/[\u00a0\u202f]/g, ' ')

const batch = (overrides: Partial<BatchBooking> = {}): BatchBooking => ({
  availability: 'ready',
  borrowerName: 'Lyon Vélo Club',
  bookingsPath: '/c/lvc/bookings/requests',
  bookingPath: (uuid) => `/c/lvc/bookings/${uuid}`,
  step: { kind: 'combination' },
  pending: false,
  book: vi.fn(),
  setVariantLines: vi.fn(),
  leaveReport: vi.fn(),
  send: vi.fn(),
  back: vi.fn(),
  ...overrides,
})

const renderDialog = ({
  json = combinationJson(),
  origin = { kind: 'circle', name: 'Lyon Vélo Club' } as StockOrigin,
  booking = batch(),
  onCreateAlert = vi.fn(),
  isMobile = false,
  linkCriteria = {
    from: '2026-06-14' as string | null,
    to: null as string | null,
    qty: 40 as number | null,
  },
} = {}) => {
  render(
    <ApolloProvider client={client}>
      <CombinationDialog
        open
        onClose={vi.fn()}
        isMobile={isMobile}
        combination={parseStockCombination(json)!}
        origin={origin}
        linkCriteria={linkCriteria}
        onCreateAlert={onCreateAlert}
        batch={booking}
      />
    </ApolloProvider>
  )

  return { booking, onCreateAlert }
}

describe('CombinationDialog', () => {
  it('titles the combination by its pickups and says where it is measured from', () => {
    renderDialog()

    const dialog = screen.getByRole('dialog', {
      name: '40 unités en 3 retraits',
    })
    expect(dialog).toHaveAccessibleDescription(
      'Trajet le plus court depuis le siège de Lyon Vélo Club. Chaque ligne devient une demande de réservation distincte.'
    )
  })

  it('lists the lines: who lends and the units taken, material, distance · availability, subtotal', () => {
    renderDialog()

    const list = screen.getByRole('list', {
      name: 'Matériels de la combinaison',
    })
    expect(list.tagName).toBe('OL')
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    // The lender as a picture (initials here), the units taken over it.
    expect(within(items[0]).getByTestId('stock-owner')).toHaveAttribute(
      'title',
      'Quartier Croix-Rousse : 12 unités'
    )
    expect(within(items[0]).getByTestId('stock-owner-count')).toHaveTextContent(
      '12'
    )
    expect(items[0]).toHaveTextContent(
      'Quartier Croix-Rousse · 0,7 km · 12 dispo'
    )
    expect(items[0]).toHaveTextContent('Gratuit')
    expect(plain(items[2].textContent)).toContain('1,20 € / jour')
    // Each line opens its material page, period step, with the dates and its own quantity.
    expect(
      within(items[2]).getByRole('link', {
        name: '4 unités à emprunter : Chaise coque blanche',
      })
    ).toHaveAttribute(
      'href',
      '/pooling/chaise-coque?book=1&start=2026-06-14&qty=4'
    )
  })

  it('sums up units, pickups, farthest distance and daily total', () => {
    renderDialog()

    const recap = screen.getByRole('group', {
      name: 'Récapitulatif de la combinaison',
    })
    expect(plain(recap.textContent)).toBe(
      '40 unités · 3 retraits · jusqu’à 5,8 km1,20 € / jour'
    )
  })

  it('follows the loop: numbered lines, its length, then the single pickup it beats', () => {
    renderDialog({ json: tourJson() })

    const dialog = screen.getByRole('dialog', {
      name: '2 unités en 2 retraits',
    })
    expect(dialog).toHaveAccessibleDescription(
      'Trajet le plus court depuis le siège de Lyon Vélo Club. Les retraits sont dans l’ordre de passage. Chaque ligne devient une demande de réservation distincte.'
    )
    const items = within(
      screen.getByRole('list', { name: 'Matériels de la combinaison' })
    ).getAllByRole('listitem')
    expect(
      items.map(
        (item) => within(item).getByTestId('stock-line-step').textContent
      )
    ).toEqual(['1', '2'])
    expect(items[0]).toHaveTextContent('Table pliante')
    const recap = screen.getByRole('group', {
      name: 'Récapitulatif de la combinaison',
    })
    expect(plain(recap.textContent)).toBe(
      '2 unités · 2 retraits · boucle de 21 kmGratuit'
    )
    const alternative = screen.getByRole('group', {
      name: 'Option à un seul retrait',
    })
    expect(alternative).toHaveTextContent(
      'Ou un seul retrait : Lot de tables · Ville de Mâcon · 236 km aller‑retour · gratuit'
    )
    const link = within(alternative).getByRole('link', {
      name: 'Lot de tables',
    })
    expect(link).toHaveAttribute(
      'href',
      '/pooling/table-lointaine?book=1&start=2026-06-14&qty=2'
    )
  })

  it('no longer says the loop once a line is left out: the farthest instead', async () => {
    renderDialog({ json: tourJson() })

    fireEvent.click(
      screen.getByRole('switch', { name: 'Inclure Table en bois' })
    )

    const recap = screen.getByRole('group', {
      name: 'Récapitulatif de la combinaison',
    })
    await waitFor(() =>
      expect(plain(recap.textContent)).toBe(
        '1 unité · 1 retrait · jusqu’à 10 kmGratuit'
      )
    )
  })

  it('numbers no line without a loop', () => {
    renderDialog()

    expect(screen.queryByTestId('stock-line-step')).not.toBeInTheDocument()
    expect(screen.queryByTestId('stock-alternative')).not.toBeInTheDocument()
  })

  it('leaves a line out: greyed, recap and button counted again, kept out of the booking', async () => {
    const { booking } = renderDialog()
    const coque = () =>
      screen.getByRole('switch', { name: 'Inclure Chaise coque blanche' })

    expect(screen.getAllByRole('switch')).toHaveLength(3)
    expect(coque()).toBeChecked()
    expect(screen.getByTestId('stock-shortfall')).toBeEmptyDOMElement()

    fireEvent.click(coque())

    const items = within(
      screen.getByRole('list', { name: 'Matériels de la combinaison' })
    ).getAllByRole('listitem')
    await waitFor(() =>
      expect(items[2]).toHaveAttribute('data-included', 'false')
    )
    expect(coque()).not.toBeChecked()
    expect(within(items[2]).getByTestId('stock-owner')).toHaveAttribute(
      'data-muted',
      'true'
    )
    const recap = screen.getByRole('group', {
      name: 'Récapitulatif de la combinaison',
    })
    expect(plain(recap.textContent)).toBe(
      '36 unités · 2 retraits · jusqu’à 3,2 kmGratuit'
    )
    // Short of the need now: said, not blocking.
    expect(screen.getByTestId('stock-shortfall')).toHaveTextContent(
      'Il manquera 4 unités.'
    )
    expect(screen.getByTestId('stock-shortfall')).toHaveAttribute(
      'aria-live',
      'polite'
    )

    fireEvent.click(
      screen.getByRole('button', { name: 'Réserver les 2 en une fois' })
    )
    expect(booking.book).toHaveBeenCalledWith({
      lines: [
        expect.objectContaining({ materialId: 'm-1', quantity: 12 }),
        expect.objectContaining({ materialId: 'm-2', quantity: 24 }),
      ],
      from: '2026-06-14',
      to: '2026-06-14',
    })

    // Back in: everything as before.
    fireEvent.click(coque())
    await waitFor(() =>
      expect(screen.getByTestId('stock-shortfall')).toBeEmptyDOMElement()
    )
    expect(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    ).toBeInTheDocument()
  })

  it('keeps at least one line: the last one kept cannot be left out', async () => {
    renderDialog()

    fireEvent.click(
      screen.getByRole('switch', { name: 'Inclure Chaise enfant empilable' })
    )
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Réserver les 2 en une fois' })
      ).toBeInTheDocument()
    )
    fireEvent.click(
      screen.getByRole('switch', { name: 'Inclure Chaise pliante bois' })
    )

    const last = await screen.findByRole('switch', {
      name: 'Inclure Chaise coque blanche Au moins un matériel reste dans la combinaison.',
    })
    expect(last).toBeChecked()
    expect(last).toBeDisabled()
    expect(screen.getByTestId('stock-shortfall')).toHaveTextContent(
      'Il manquera 36 unités.'
    )
    expect(
      screen.getByRole('button', { name: 'Réserver en une fois' })
    ).toBeInTheDocument()
  })

  it('books the lines at once, or offers an alert instead', () => {
    const { booking, onCreateAlert } = renderDialog()

    fireEvent.click(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    )
    expect(booking.book).toHaveBeenCalledWith({
      lines: [
        {
          materialId: 'm-1',
          slug: 'chaise-enfant',
          name: 'Chaise enfant empilable',
          lenderLabel: 'Quartier Croix-Rousse',
          quantity: 12,
          // Without hits: no picture, initials for the lender.
          cover: null,
          owner: { label: 'Quartier Croix-Rousse', src: null, kind: 'circle' },
          variantLines: [],
        },
        {
          materialId: 'm-2',
          slug: 'chaise-pliante',
          name: 'Chaise pliante bois',
          lenderLabel: 'Ville de Villeurbanne',
          quantity: 24,
          cover: null,
          owner: { label: 'Ville de Villeurbanne', src: null, kind: 'circle' },
          variantLines: [],
        },
        {
          materialId: 'm-3',
          slug: 'chaise-coque',
          name: 'Chaise coque blanche',
          lenderLabel: 'MJC Monplaisir',
          quantity: 4,
          cover: null,
          owner: { label: 'MJC Monplaisir', src: null, kind: 'circle' },
          variantLines: [],
        },
      ],
      from: '2026-06-14',
      to: '2026-06-14',
    })
    fireEvent.click(
      screen.getByRole('button', { name: 'Créer une alerte à la place' })
    )
    expect(onCreateAlert).toHaveBeenCalled()
  })

  it("books on the period the availability was computed on, not the URL's", () => {
    const json = JSON.parse(combinationJson())
    json.computedOn = { candidates: 3, from: '2026-06-14', to: '2026-06-16' }
    // The URL's period was not askable: the API combined on another one, or none.
    const { booking } = renderDialog({
      json: JSON.stringify(json),
      linkCriteria: { from: '2026-06-10', to: '2027-06-10', qty: 40 },
    })

    fireEvent.click(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    )
    expect(booking.book).toHaveBeenCalledWith(
      expect.objectContaining({ from: '2026-06-14', to: '2026-06-16' })
    )
  })

  it('sends nothing when the combination was computed without dates', () => {
    const json = JSON.parse(combinationJson())
    json.computedOn = { candidates: 3, from: null, to: null }
    const { booking } = renderDialog({ json: JSON.stringify(json) })

    fireEvent.click(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    )
    expect(booking.book).not.toHaveBeenCalled()
  })

  it('keeps "Book the N at once" reachable but inert in a network context, with its reason', () => {
    const { booking } = renderDialog({
      booking: batch({ availability: 'networkContext' }),
    })

    const button = screen.getByRole('button', {
      name: 'Réserver les 3 en une fois',
    })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    expect(button).toHaveAccessibleDescription(
      'Un réseau ne peut pas emprunter : choisissez une communauté ou « pour moi » pour réserver.'
    )
    fireEvent.click(button)
    expect(booking.book).not.toHaveBeenCalled()
  })

  it('short: what is missing, an alert, and "Publish a request" coming soon', () => {
    const { onCreateAlert } = renderDialog({
      json: insufficientJson(),
      origin: { kind: 'user' },
    })

    expect(
      screen.getByRole('dialog', { name: 'Options pour 40 unités' })
    ).toHaveAccessibleDescription(
      'Trajet le plus court depuis votre adresse. Chaque ligne devient une demande de réservation distincte.'
    )
    expect(screen.getByTestId('stock-missing')).toHaveTextContent(
      'Il manque 8 unités'
    )
    expect(screen.getByTestId('stock-missing')).toHaveTextContent(
      'Même en combinant les matériels les plus proches, vous réunissez 32 unités sur 40'
    )
    expect(screen.getByText('Prix selon les fiches')).toBeInTheDocument()
    // Nothing to book here: no switch.
    expect(screen.queryByRole('switch')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /en une fois/ })
    ).not.toBeInTheDocument()

    const publish = screen.getByRole('button', { name: 'Publier une demande' })
    expect(publish).toHaveAttribute('aria-disabled', 'true')
    expect(publish).toHaveAccessibleDescription('Bientôt disponible')
    fireEvent.click(screen.getByRole('button', { name: 'Créer une alerte' }))
    expect(onCreateAlert).toHaveBeenCalled()
  })

  it('opens as a sheet from the bottom on mobile', () => {
    renderDialog({ isMobile: true })

    expect(
      screen.getByRole('dialog', { name: '40 unités en 3 retraits' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Réserver les 3 en une fois' })
    ).toBeInTheDocument()
  })
})
