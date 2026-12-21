import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'

import {
  ChecklistItemType,
  ChecklistType,
  PickUpMaterialBookingDocument,
  PickUpMaterialBookingOccurrenceDocument,
} from '@/graphql/api/generated'
import { render } from '@/test-utils'

import { BookingStatusActionButton } from '..'

const IRI = '/material_bookings/b-1'
const OCC_IRI = '/material_booking_occurrences/o-1'
const clientQuery = vi.fn()
const pickUp = vi.fn()
const pickUpOccurrence = vi.fn()
const otherMutation = vi.fn()
const toastError = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { context?: string }) =>
      opts?.context ? `${key}_${opts.context}` : key,
  }),
}))
vi.mock('@apollo/client/react', () => ({
  useApolloClient: () => ({ query: clientQuery }),
  useQuery: () => ({ data: undefined, loading: false }),
  useMutation: (document: unknown) => [
    document === PickUpMaterialBookingDocument
      ? pickUp
      : document === PickUpMaterialBookingOccurrenceDocument
        ? pickUpOccurrence
        : otherMutation,
  ],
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

const tomorrow = new Date()
tomorrow.setDate(tomorrow.getDate() + 1)

const row = {
  id: IRI,
  status: 'confirmed',
  startDate: tomorrow.toISOString(),
  endDate: new Date(tomorrow.getTime() + 86_400_000).toISOString(),
  pickedUpAt: undefined,
  statusTransitionAvailables: ['return', 'close', 'counter_proposal'],
}

function loadedBooking(checklist: unknown[] = []) {
  return {
    data: {
      materialBooking: {
        ...row,
        material: null,
        bookingOptions: { edges: [] },
        returnChecklistItems: {
          edges: checklist.map((node) => ({ node })),
        },
      },
    },
  }
}

const requiredItem = {
  id: '/material_booking_return_checklist_items/c-1',
  label: "Photo de l'état",
  description: null,
  position: 0,
  checkedByBorrower: false,
  validatedByOwner: false,
  checklistType: ChecklistType.Pickup,
  itemType: ChecklistItemType.Checkbox,
  required: true,
  textValue: null,
  files: { edges: [] },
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
  clientQuery.mockReset()
  pickUp.mockReset()
  pickUp.mockResolvedValue({
    data: {
      pickUpMaterialBooking: {
        materialBooking: { id: IRI, status: 'confirmed' },
      },
    },
  })
  pickUpOccurrence.mockReset()
  pickUpOccurrence.mockResolvedValue({
    data: {
      pickUpMaterialBookingOccurrence: {
        materialBookingOccurrence: {
          id: OCC_IRI,
          position: 1,
          status: 'active',
        },
      },
    },
  })
  toastError.mockReset()
})

const handOver = () =>
  screen.getByRole('button', { name: 'pooling.booking.action_pick_up' })

/** Nos Communs : sans liste de contrôle, la remise demande « Êtes-vous sûr ? ». */
const confirmHandOver = async () =>
  userEvent.click(
    await screen.findByRole('button', {
      name: 'nosCommuns.confirmationEtape.remise.oui',
    })
  )

describe('BookingStatusActionButton and the handover', () => {
  it('offers the handover of a confirmed booking starting tomorrow', () => {
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    expect(handOver()).toBeInTheDocument()
  })

  it('does not offer it once the material left', () => {
    render(
      <BookingStatusActionButton
        id={IRI}
        actionBooking={{ ...row, pickedUpAt: new Date().toISOString() }}
      />
    )

    expect(
      screen.queryByRole('button', { name: 'pooling.booking.action_pick_up' })
    ).not.toBeInTheDocument()
  })

  it('records it once confirmed, without a pickup checklist', async () => {
    clientQuery.mockResolvedValue(loadedBooking())
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    await userEvent.click(handOver())
    await confirmHandOver()

    await waitFor(() =>
      expect(pickUp).toHaveBeenCalledWith({ variables: { id: IRI } })
    )
  })

  it('asks before recording it, and records nothing on « Pas encore »', async () => {
    clientQuery.mockResolvedValue(loadedBooking())
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    await userEvent.click(handOver())
    await userEvent.click(
      await screen.findByRole('button', {
        name: 'nosCommuns.confirmationEtape.pasEncore',
      })
    )

    expect(pickUp).not.toHaveBeenCalled()
  })

  it('goes through the checklist first, its required items holding it back', async () => {
    clientQuery.mockResolvedValue(loadedBooking([requiredItem]))
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    await userEvent.click(handOver())

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveTextContent('pooling.booking.pickUp.dialogTitle')
    expect(
      screen
        .getAllByRole('button', { name: 'pooling.booking.action_pick_up' })
        .at(-1)
    ).toBeDisabled()
    expect(pickUp).not.toHaveBeenCalled()
  })

  it('explains a refusal of the API', async () => {
    const { CombinedGraphQLErrors } = await import('@apollo/client/errors')
    clientQuery.mockResolvedValue(loadedBooking())
    pickUp.mockRejectedValue(
      new CombinedGraphQLErrors({
        errors: [{ message: 'BOOKING_PICK_UP_TOO_EARLY' }],
      })
    )
    render(<BookingStatusActionButton id={IRI} actionBooking={row} />)

    await userEvent.click(handOver())
    await confirmHandOver()

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        'toasts:pooling.booking.pickUp.errors.BOOKING_PICK_UP_TOO_EARLY'
      )
    )
  })

  it('calls pickUpMaterialBookingOccurrence for a recurring booking', async () => {
    const recurringRow = {
      ...row,
      currentOccurrence: {
        id: OCC_IRI,
        position: 1,
        startDate: tomorrow.toISOString(),
        endDate: row.endDate,
        status: 'active',
        pickedUpAt: undefined,
        returnedAt: undefined,
      },
    }
    clientQuery.mockResolvedValue({
      data: {
        materialBooking: {
          ...recurringRow,
          currentOccurrence: {
            ...recurringRow.currentOccurrence,
            checklistItems: { edges: [] },
          },
          material: null,
          bookingOptions: { edges: [] },
          returnChecklistItems: { edges: [] },
        },
      },
    })
    render(<BookingStatusActionButton id={IRI} actionBooking={recurringRow} />)

    await userEvent.click(handOver())
    await confirmHandOver()

    await waitFor(() =>
      expect(pickUpOccurrence).toHaveBeenCalledWith({
        variables: { id: OCC_IRI },
      })
    )
  })
})
