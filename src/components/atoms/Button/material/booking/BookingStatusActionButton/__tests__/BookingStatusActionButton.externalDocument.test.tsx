import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'

import { BookingContractTemplateSource } from '@/graphql/api/generated'
import { render } from '@/test-utils'

import { BookingStatusActionButton } from '..'

let flagOn = true
let booking: Record<string, unknown> = {}
const changeStatus = vi.fn()
const fireConfetti = vi.fn()
const toastInfo = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { context?: string }) =>
      opts?.context ? `${key}_${opts.context}` : key,
  }),
}))
vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({}),
  useQuery: () => ({ data: { materialBooking: booking }, loading: false }),
  useMutation: () => [changeStatus],
}))
vi.mock('@/apollo/refetchActiveQueries', () => ({
  refetchActiveApolloQueries: vi.fn(),
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))
vi.mock('@/hooks/featureFlags/useContractTemplatesFeature', () => ({
  useContractTemplatesFeature: () => flagOn,
}))
vi.mock('@/hooks/useContextualPath', () => ({
  useContextualPath: () => ({
    generateContextualPath: (_key: string, params?: { id?: string }) =>
      `/bookings/${params?.id}`,
  }),
}))
// The real helper pulls the whole i18n bundle; these bookings carry no material anyway.
vi.mock('@/utils/booking/showBookingSuccessToast', () => ({
  showBookingSuccessToast: vi.fn(),
}))
vi.mock('@/utils/confetti/viewportConfetti', () => ({
  fireViewportConfettiNearToastStack: () => fireConfetti(),
}))
vi.mock('react-toastify', () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    info: (...args: unknown[]) => toastInfo(...args),
  }),
}))
vi.mock(
  '@/components/views/pooling/my/booking/document/external/LazyUploadBookingDocumentDialog',
  () => ({
    LazyUploadBookingDocumentDialog: ({
      bookingIri,
      step,
      bookingHref,
      onClose,
      finalFocusEl,
    }: {
      bookingIri: string
      step: string | null
      bookingHref?: string | null
      onClose: () => void
      finalFocusEl?: () => HTMLElement | null
    }) =>
      step ? (
        <div role="dialog">
          upload dialog on {step} for {bookingIri} linking {bookingHref}
          <button
            type="button"
            onClick={() => {
              onClose()
              // What the real dialog does once unmounted.
              setTimeout(() => finalFocusEl?.()?.focus())
            }}
          >
            close upload dialog
          </button>
        </div>
      ) : null,
  })
)

const IRI = '/material_bookings/b-1'

function bookingWith(overrides: Record<string, unknown>) {
  return {
    id: IRI,
    status: 'pending',
    statusTransitionAvailables: ['confirm'],
    material: null,
    documentSource: BookingContractTemplateSource.External,
    contract: undefined,
    ...overrides,
  }
}

async function clickAction(action: string) {
  render(<BookingStatusActionButton id={IRI} />)
  await userEvent.click(
    screen.getByRole('button', { name: `pooling.booking.action_${action}` })
  )
  await waitFor(() => expect(changeStatus).toHaveBeenCalled())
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
  flagOn = true
  changeStatus.mockReset()
  changeStatus.mockResolvedValue({
    data: {
      changeStatusMaterialBooking: {
        materialBooking: { id: IRI, status: 'confirmed' },
      },
    },
  })
  fireConfetti.mockReset()
  toastInfo.mockReset()
})

describe('BookingStatusActionButton and the external document', () => {
  it('opens the upload dialog after confirming an external booking', async () => {
    booking = bookingWith({})
    await clickAction('confirm')

    expect(
      await screen.findByText(
        `upload dialog on upload for ${IRI} linking /bookings/b-1`
      )
    ).toBeInTheDocument()
    expect(fireConfetti).not.toHaveBeenCalled()
  })

  it('returns focus to the next status action once the dialog is closed', async () => {
    booking = bookingWith({})
    await clickAction('confirm')
    await screen.findByRole('dialog')

    // The confirmation that opened the dialog is gone: the booking moved on.
    booking = bookingWith({
      status: 'confirmed',
      statusTransitionAvailables: ['cancel'],
    })
    await userEvent.click(
      screen.getByRole('button', { name: 'close upload dialog' })
    )

    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'pooling.booking.action_cancel' })
      ).toHaveFocus()
    )
  })

  it('opens it while the contract still awaits its file', async () => {
    booking = bookingWith({
      contract: { id: '/c/1', generationStatus: 'awaiting_upload' },
    })
    await clickAction('confirm')

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('points to the documents tab when the file is already there', async () => {
    booking = bookingWith({
      contract: { id: '/c/1', generationStatus: 'ready' },
    })
    await clickAction('confirm')

    await waitFor(() =>
      expect(toastInfo).toHaveBeenCalledWith(
        'toasts:pooling.booking.externalDocument.seeDocumentsTab'
      )
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('never opens it when the borrower accepts', async () => {
    booking = bookingWith({ statusTransitionAvailables: ['accept'] })
    await clickAction('accept')

    await waitFor(() => expect(fireConfetti).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(toastInfo).not.toHaveBeenCalled()
  })

  it('never opens it for a generated document', async () => {
    booking = bookingWith({
      documentSource: BookingContractTemplateSource.PlatformStandard,
    })
    await clickAction('confirm')

    await waitFor(() => expect(fireConfetti).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('never opens it while the feature flag is off', async () => {
    flagOn = false
    booking = bookingWith({})
    await clickAction('confirm')

    await waitFor(() => expect(fireConfetti).toHaveBeenCalled())
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
