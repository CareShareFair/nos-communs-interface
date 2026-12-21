import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'

import { render } from '@/test-utils'

import { BookingStatusActionButton } from '..'

const IRI = '/material_bookings/b-1'
const useQuery = vi.fn()
const clientQuery = vi.fn()
const changeStatus = vi.fn()
const toastError = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { context?: string }) =>
      opts?.context ? `${key}_${opts.context}` : key,
  }),
}))
vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ query: clientQuery }),
  useQuery: (...args: unknown[]) => useQuery(...args),
  useMutation: () => [changeStatus],
}))
vi.mock('@/apollo/refetchActiveQueries', () => ({
  refetchActiveApolloQueries: vi.fn(),
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))
vi.mock('@/hooks/featureFlags/useContractTemplatesFeature', () => ({
  useContractTemplatesFeature: () => false,
}))
vi.mock('@/hooks/useContextualPath', () => ({
  useContextualPath: () => ({ generateContextualPath: () => '/bookings/b-1' }),
}))
vi.mock('@/utils/booking/showBookingSuccessToast', () => ({
  showBookingSuccessToast: vi.fn(),
}))
vi.mock('@/utils/confetti/viewportConfetti', () => ({
  fireViewportConfettiNearToastStack: vi.fn(),
}))
vi.mock('react-toastify', () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: (...args: unknown[]) => toastError(...args),
    info: vi.fn(),
  }),
}))
vi.mock(
  '@/components/views/pooling/my/booking/document/external/LazyUploadBookingDocumentDialog',
  () => ({ LazyUploadBookingDocumentDialog: () => null })
)

const row = {
  id: IRI,
  status: 'pending',
  startDate: '2098-12-30T00:00:00+00:00',
  endDate: '2099-01-01T00:00:00+00:00',
  pickedUpAt: undefined,
  statusTransitionAvailables: ['confirm', 'reject'],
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
  useQuery.mockReset()
  useQuery.mockReturnValue({ data: undefined, loading: false })
  clientQuery.mockReset()
  clientQuery.mockResolvedValue({
    data: {
      materialBooking: {
        ...row,
        material: null,
        bookingOptions: { edges: [] },
        returnChecklistItems: { edges: [] },
      },
    },
  })
  toastError.mockReset()
  changeStatus.mockReset()
  changeStatus.mockResolvedValue({
    data: {
      changeStatusMaterialBooking: {
        materialBooking: { id: IRI, status: 'confirmed' },
      },
    },
  })
})

describe('BookingStatusActionButton on a list row', () => {
  it('shows the row actions without loading the booking', () => {
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    expect(
      screen.getByRole('button', { name: 'pooling.booking.action_confirm' })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'pooling.booking.action_reject' })
    ).toBeInTheDocument()
    expect(useQuery).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ skip: true })
    )
    expect(clientQuery).not.toHaveBeenCalled()
  })

  it('loads the booking once clicked, then changes its status', async () => {
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.booking.action_confirm' })
    )

    await waitFor(() =>
      expect(changeStatus).toHaveBeenCalledWith({
        variables: { id: IRI, transition: 'confirm', message: undefined },
      })
    )
    expect(clientQuery).toHaveBeenCalledTimes(1)
    expect(clientQuery).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { id: IRI } })
    )
  })

  it('loads the booking afresh on every click, its status having moved on', async () => {
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)
    const confirm = screen.getByRole('button', {
      name: 'pooling.booking.action_confirm',
    })

    await userEvent.click(confirm)
    await waitFor(() => expect(changeStatus).toHaveBeenCalledTimes(1))
    await userEvent.click(confirm)
    await waitFor(() => expect(changeStatus).toHaveBeenCalledTimes(2))

    expect(clientQuery).toHaveBeenCalledTimes(2)
    expect(clientQuery).toHaveBeenCalledWith(
      expect.objectContaining({ fetchPolicy: 'network-only' })
    )
  })

  it('tells the user when the booking cannot be loaded, and changes nothing', async () => {
    clientQuery.mockRejectedValue(new Error('offline'))
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    await userEvent.click(
      screen.getByRole('button', { name: 'pooling.booking.action_confirm' })
    )

    await waitFor(() => expect(toastError).toHaveBeenCalled())
    expect(changeStatus).not.toHaveBeenCalled()
    expect(
      screen.getByRole('button', { name: 'pooling.booking.action_confirm' })
    ).toBeEnabled()
  })
})
