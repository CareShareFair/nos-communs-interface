import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string, opts?: { count?: number }) => k }),
}))

import { FleetOptionStockAlertRow } from '../FleetOptionStockAlertRow'
import type { FleetOptionStockAlertParsed } from '../fleetSectionModel'

const baseRow: FleetOptionStockAlertParsed = {
  materialOptionId: 'opt-1',
  materialSlug: 'lug-ref',
  materialName: 'Luggage',
  materialMainPictureUrl: null,
  optionMainPictureUrl: null,
  optionTitle: 'Pad kit',
  stockQuantity: 2,
  stockAlertThreshold: 5,
  belowThreshold: true,
  projectedReservationShortage: false,
  recommendedRestockQuantity: null,
}

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

function renderRow(row: FleetOptionStockAlertParsed, onOpenStock = vi.fn()) {
  return render(
    <>
      <FleetOptionStockAlertRow
        row={row}
        placeholderImage="/ph.png"
        placeholderBackdrop="linear-gradient(red,blue)"
        onOpenStock={onOpenStock}
      />
    </>
  )
}

describe('FleetOptionStockAlertRow', () => {
  it('shows option title link and stock line when no shortage', () => {
    renderRow(baseRow)
    expect(screen.getByRole('link', { name: 'Pad kit' })).toBeInTheDocument()
    expect(
      screen.getByText('communities.dashboard.fleet.stockCompact')
    ).toBeInTheDocument()
  })

  it('shows restock warning when projected shortage', () => {
    renderRow({
      ...baseRow,
      projectedReservationShortage: true,
      recommendedRestockQuantity: 4,
      belowThreshold: false,
    })
    expect(
      screen.getByText('communities.dashboard.fleet.restockLine')
    ).toBeInTheDocument()
  })

  it('calls onOpenStock when settings button clicked', async () => {
    const user = userEvent.setup()
    const onOpenStock = vi.fn()
    renderRow(baseRow, onOpenStock)
    await user.click(
      screen.getByRole('button', {
        name: 'communities.dashboard.fleet.openStockDialog',
      })
    )
    expect(onOpenStock).toHaveBeenCalledWith(baseRow)
  })
})
