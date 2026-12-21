import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { parseBatchReport } from '../batchBooking'
import { batchBookingCards } from '../batchBookingCards'
import { BatchSuccessStack } from '../BatchSuccessStack'

vi.mock('react-i18next', async () => {
  const { realI18n: make } = await import('./stockFixtures')
  const i18n = make('fr')
  return {
    useTranslation: () => ({ t: i18n.t.bind(i18n), i18n }),
    Trans: ({ children }: { children?: unknown }) => children,
  }
})

const confetti = vi.hoisted(() => vi.fn())
vi.mock('@/utils/confetti/viewportConfetti', () => ({
  fireViewportConfettiNearToastStack: confetti,
}))

vi.mock('@/hooks/useContextualPath', () => ({
  useContextualPath: () => ({
    generateContextualPath: (_key: string, params?: { id?: string }) =>
      `/my/bookings/${params?.id}`,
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

const line = (materialId: string, name: string) => ({
  materialId,
  slug: materialId,
  name,
  lenderLabel: 'MJC',
  quantity: 2,
  cover: null,
  owner: { label: 'MJC Monplaisir', src: null, kind: 'circle' as const },
  variantLines: [],
})

const lines = [
  line('m-1', 'Chaise enfant empilable'),
  line('m-2', 'Chaise pliante bois'),
  line('m-3', 'Chaise coque blanche'),
]

const cards = (count: number) =>
  batchBookingCards(
    parseBatchReport(
      JSON.stringify(
        lines.slice(0, count).map((l, index) => ({
          materialId: l.materialId,
          status: 'sent',
          bookingId: `/material_bookings/b-${index + 1}`,
        }))
      ),
      lines.slice(0, count)
    ),
    { lines: lines.slice(0, count), from: '2026-06-14', to: '2026-06-14' },
    {
      user: { id: '/users/camille', fullname: 'Camille Dupont', avatar: null },
      circle: null,
    }
  )

describe('BatchSuccessStack', () => {
  it('piles the cards: the first in front, the count, confetti, and the link to the bookings', async () => {
    const onNavigate = vi.fn()
    render(
      <BatchSuccessStack
        cards={cards(3)}
        bookingsPath="/my/bookings/requests"
        borrowerName={null}
        onNavigate={onNavigate}
      />
    )

    const stack = screen.getByTestId('batch-success')
    expect(stack).toHaveTextContent('3 demandes envoyées')
    expect(screen.getByTestId('batch-success-count')).toHaveTextContent('3')
    // One card shown, the two others behind it as the ghosts of a pile.
    expect(
      within(stack).getAllByRole('link', { name: / — Chaise / })
    ).toHaveLength(1)
    expect(screen.getAllByTestId('batch-success-ghost')).toHaveLength(2)
    expect(
      within(stack).getByRole('link', { name: / — Chaise enfant empilable$/ })
    ).toHaveAttribute('href', '/my/bookings/b-1')
    // Fired once the toast has had a frame to lay out.
    await waitFor(() => expect(confetti).toHaveBeenCalledTimes(1))

    const find = within(stack).getByRole('link', {
      name: 'Les retrouver dans mes réservations',
    })
    expect(find).toHaveAttribute('href', '/my/bookings/requests')
    fireEvent.click(find)
    expect(onNavigate).toHaveBeenCalled()
  })

  it('lays the pile out on "Show the N", and folds it back', () => {
    render(
      <BatchSuccessStack
        cards={cards(3)}
        bookingsPath="/c/lvc/bookings/requests"
        borrowerName="Lyon Vélo Club"
        onNavigate={vi.fn()}
      />
    )

    const toggle = screen.getByRole('button', { name: 'Voir les 3 demandes' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(toggle)

    expect(screen.getAllByRole('link', { name: / — Chaise / })).toHaveLength(3)
    expect(screen.queryByTestId('batch-success-count')).not.toBeInTheDocument()
    expect(screen.queryByTestId('batch-success-ghost')).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'Les retrouver dans les réservations de Lyon Vélo Club',
      })
    ).toHaveAttribute('href', '/c/lvc/bookings/requests')
    fireEvent.click(screen.getByRole('button', { name: 'Replier' }))
    expect(screen.getAllByRole('link', { name: / — Chaise / })).toHaveLength(1)
  })

  it('is a single card, without pile nor toggle, for one request', () => {
    render(
      <BatchSuccessStack
        cards={cards(1)}
        bookingsPath="/my/bookings/requests"
        borrowerName={null}
        onNavigate={vi.fn()}
      />
    )

    expect(screen.getByTestId('batch-success')).toHaveTextContent(
      '1 demande envoyée'
    )
    expect(screen.queryByTestId('batch-success-count')).not.toBeInTheDocument()
    expect(screen.queryByTestId('batch-success-ghost')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Voir/ })
    ).not.toBeInTheDocument()
  })

  it('shows one ghost behind the card for two requests', () => {
    render(
      <BatchSuccessStack
        cards={cards(2)}
        bookingsPath="/my/bookings/requests"
        borrowerName={null}
        onNavigate={vi.fn()}
      />
    )

    expect(screen.getAllByTestId('batch-success-ghost')).toHaveLength(1)
    expect(screen.getByTestId('batch-success-count')).toHaveTextContent('2')
  })
})
