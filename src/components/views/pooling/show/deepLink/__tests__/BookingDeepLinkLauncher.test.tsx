import { screen } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { BookingDeepLinkLauncher } from '../BookingDeepLinkLauncher'
import type { BookingDeepLink } from '../useBookingDeepLink'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

const captureEvent = vi.fn()
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent }),
}))

let globalContext: { contextIri: string | null; isUser: boolean }
vi.mock('@/hooks/useContext', () => ({
  useContext: () => globalContext,
}))

const switchContext = vi.fn()
let isSwitching = false
vi.mock('@/hooks/useSwitchContext', () => ({
  useSwitchContext: () => ({ switchContext, isSwitching }),
}))

const USER = '/users/camille'
const LVC = {
  kind: 'circle' as const,
  iri: '/circles/lvc',
  slug: 'lvc',
  name: 'La Vie Collective',
}

const deepLink = (patch: Partial<BookingDeepLink> = {}): BookingDeepLink => ({
  book: true,
  selection: { startDate: '2026-06-14', endDate: '2026-06-15', quantity: 2 },
  target: null,
  consumeBook: vi.fn(),
  ...patch,
})

const renderLauncher = (
  link: BookingDeepLink,
  { canBook = true }: { canBook?: boolean } = {}
) => {
  const onOpenBooking = vi.fn()
  const view = render(
    <BookingDeepLinkLauncher
      deepLink={link}
      materialId="/materials/chaise"
      canBook={canBook}
      onOpenBooking={onOpenBooking}
    />
  )

  return { onOpenBooking, ...view }
}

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
  globalContext = { contextIri: null, isUser: true }
  isSwitching = false
  switchContext.mockReset()
  switchContext.mockResolvedValue({ success: true })
  captureEvent.mockClear()
})

describe('BookingDeepLinkLauncher', () => {
  it('does nothing on a plain material page', () => {
    const link = deepLink({ book: false, selection: null })
    const { onOpenBooking } = renderLauncher(link)

    expect(onOpenBooking).not.toHaveBeenCalled()
    expect(switchContext).not.toHaveBeenCalled()
    expect(link.consumeBook).not.toHaveBeenCalled()
  })

  it('opens the period step once and drops book=1', () => {
    const link = deepLink()
    const { onOpenBooking, rerender } = renderLauncher(link)

    expect(onOpenBooking).toHaveBeenCalledTimes(1)
    expect(link.consumeBook).toHaveBeenCalledTimes(1)
    expect(captureEvent).toHaveBeenCalledWith('booking_deep_link_opened', {
      material_id: '/materials/chaise',
      for: null,
      has_dates: true,
      quantity: 2,
    })

    rerender(
      <BookingDeepLinkLauncher
        deepLink={link}
        materialId="/materials/chaise"
        canBook
        onOpenBooking={onOpenBooking}
      />
    )
    expect(onOpenBooking).toHaveBeenCalledTimes(1)
  })

  it('waits until the page lets the context book', () => {
    const { onOpenBooking } = renderLauncher(deepLink(), { canBook: false })

    expect(onOpenBooking).not.toHaveBeenCalled()
  })

  it('switches to the administered circle before opening the step', () => {
    const link = deepLink({ target: LVC })
    const { onOpenBooking, rerender } = renderLauncher(link)

    expect(switchContext).toHaveBeenCalledWith('/circles/lvc', LVC.name)
    expect(onOpenBooking).not.toHaveBeenCalled()

    // The switch is done: the page now books for the circle.
    globalContext = { contextIri: '/circles/lvc', isUser: false }
    rerender(
      <BookingDeepLinkLauncher
        deepLink={link}
        materialId="/materials/chaise"
        canBook
        onOpenBooking={onOpenBooking}
      />
    )

    expect(switchContext).toHaveBeenCalledTimes(1)
    expect(onOpenBooking).toHaveBeenCalledTimes(1)
  })

  it('does not switch when the page already books for the circle', () => {
    globalContext = { contextIri: '/circles/lvc', isUser: false }
    const { onOpenBooking } = renderLauncher(deepLink({ target: LVC }))

    expect(switchContext).not.toHaveBeenCalled()
    expect(onOpenBooking).toHaveBeenCalledTimes(1)
  })

  it('switches back to me when the search was for me', () => {
    globalContext = { contextIri: '/circles/lvc', isUser: false }
    renderLauncher(deepLink({ target: { kind: 'me', iri: USER } }))

    expect(switchContext).toHaveBeenCalledWith(USER, null)
  })

  it('books for me and says so for a circle I do not administer', () => {
    globalContext = { contextIri: '/circles/mjc', isUser: false }
    renderLauncher(
      deepLink({ target: { kind: 'rejected', iri: USER, slug: 'mjc' } })
    )

    expect(switchContext).toHaveBeenCalledWith(USER, null)
    expect(
      screen.getByText('pooling.material.bookingDeepLink.forMe.title')
    ).toBeInTheDocument()
  })

  it('never switches without book=1', () => {
    globalContext = { contextIri: null, isUser: true }
    const { onOpenBooking } = renderLauncher(
      deepLink({ book: false, target: LVC })
    )

    expect(switchContext).not.toHaveBeenCalled()
    expect(onOpenBooking).not.toHaveBeenCalled()
  })
})
