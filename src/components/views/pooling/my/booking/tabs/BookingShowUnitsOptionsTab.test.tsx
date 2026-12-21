import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { BookingShowUnitsOptionsTab } from './BookingShowUnitsOptionsTab'
import * as UseBookingUnitsOptionsModule from './useBookingUnitsOptions'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: any) => {
      if (options?.count) return `${key} ${options.count}`
      if (options?.max) return `${key} max ${options.max}`
      return key
    },
  }),
  initReactI18next: {
    type: '3rdParty',
    init: () => {},
  },
}))

vi.mock('./useBookingUnitsOptions')
vi.mock('./variants/BookingVariantLinesCard', () => ({
  BookingVariantLinesCard: ({ borrowerName }: { borrowerName: string }) => (
    <div>variants card for {borrowerName}</div>
  ),
}))

const baseState = (): ReturnType<
  typeof UseBookingUnitsOptionsModule.useBookingUnitsOptions
> => ({
  canManageInstances: true,
  isSingleInstanceMaterial: false,
  isStockOnly: false,
  maxRequestedQty: 10,
  canEditQuantity: false,
  hasVariantLines: false,
  editedQuantity: null,
  setEditedQuantity: vi.fn(),
  displayQuantity: 2,
  quantityDirty: false,
  instancesPageSize: 10,
  setInstancesPageSize: vi.fn(),
  setInstancesBeforeCursor: vi.fn(),
  setInstancesAfterCursor: vi.fn(),
  isLoadingInstances: false,
  isSavingInstances: false,
  allMaterialInstances: [],
  displayedInstances: [],
  editedInstances: null,
  hasInstanceChanges: false,
  swapDialogData: null,
  setSwapDialogData: vi.fn(),
  addCount: 1,
  setAddCount: vi.fn(),
  handleRemoveInstance: vi.fn(),
  handleSwapOrAddInstance: vi.fn(),
  handleAddInstances: vi.fn(),
  handleSaveInstances: vi.fn(),
  optionsPersist: null,
  registerOptionsPersist: vi.fn(),
  showUnifiedSave: false,
  unifiedSaveLoading: false,
  handleUnifiedSave: vi.fn(),
  showInstancesUnitsBlock: true,
  showStockUnitsBlock: false,
  hasUnits: true,
  hasOptions: false,
  addableCount: 0,
  instancesPageInfo: undefined,
})

describe('BookingShowUnitsOptionsTab', () => {
  it('should render quantity and unit cards when hasUnits is true', () => {
    vi.spyOn(
      UseBookingUnitsOptionsModule,
      'useBookingUnitsOptions'
    ).mockReturnValue(baseState())

    const booking = { requestedQuantity: 2 } as any
    render(
      <ChakraProvider value={defaultSystem}>
        <BookingShowUnitsOptionsTab
          booking={booking}
          startDate="2026-06-10"
          endDate="2026-06-12"
          materialThumbnailUrl={null}
          bookingIri="/api/1"
          isOwner={true}
        />
      </ChakraProvider>
    )

    expect(
      screen.getByText('pooling.booking.instances.title')
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.booking.addons.cardTitle')
    ).toBeInTheDocument()
  })

  it('should render without instances block if hasUnits is false', () => {
    vi.spyOn(
      UseBookingUnitsOptionsModule,
      'useBookingUnitsOptions'
    ).mockReturnValue({
      ...baseState(),
      isSingleInstanceMaterial: true,
      displayQuantity: 1,
      showInstancesUnitsBlock: false,
      hasUnits: false,
    })

    const booking = { requestedQuantity: 1 } as any
    render(
      <ChakraProvider value={defaultSystem}>
        <BookingShowUnitsOptionsTab
          booking={booking}
          startDate="2026-06-10"
          endDate="2026-06-12"
          materialThumbnailUrl={null}
          bookingIri="/api/1"
          isOwner={true}
        />
      </ChakraProvider>
    )

    expect(
      screen.queryByText('pooling.booking.instances.title')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText('pooling.booking.addons.cardTitle')
    ).toBeInTheDocument()
  })

  it('mounts the variants card and drops the whole-material subtitle when the booking has lines', () => {
    vi.spyOn(
      UseBookingUnitsOptionsModule,
      'useBookingUnitsOptions'
    ).mockReturnValue({ ...baseState(), hasVariantLines: true })

    render(
      <ChakraProvider value={defaultSystem}>
        <BookingShowUnitsOptionsTab
          booking={{ requestedQuantity: 2 } as any}
          startDate="2026-06-10"
          endDate="2026-06-12"
          materialThumbnailUrl={null}
          bookingIri="/api/1"
          isOwner={true}
          borrowerName="Leny"
        />
      </ChakraProvider>
    )

    expect(screen.getByText('variants card for Leny')).toBeInTheDocument()
    expect(
      screen.queryByText(/pooling.booking.instances.availableSubtitle/)
    ).not.toBeInTheDocument()
  })

  it('shows the whole-material subtitle without lines', () => {
    vi.spyOn(
      UseBookingUnitsOptionsModule,
      'useBookingUnitsOptions'
    ).mockReturnValue(baseState())

    render(
      <ChakraProvider value={defaultSystem}>
        <BookingShowUnitsOptionsTab
          booking={{ requestedQuantity: 2 } as any}
          startDate="2026-06-10"
          endDate="2026-06-12"
          materialThumbnailUrl={null}
          bookingIri="/api/1"
          isOwner={true}
        />
      </ChakraProvider>
    )

    expect(screen.queryByText(/variants card/)).not.toBeInTheDocument()
    expect(
      screen.getByText(/pooling.booking.instances.availableSubtitle/)
    ).toBeInTheDocument()
  })
})
