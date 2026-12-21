import { describe, expect, it } from 'vitest'

import definition from '@/components/admin/list/core/__fixtures__/list-definition-booking.json'
import { itRendersTheDefinition } from '@/components/admin/list/core/__tests__/configContract'
import { fieldOf } from '@/components/admin/list/core/entityConfig'
import { initialViewOf } from '@/components/admin/list/useListUrlState'

import {
  type AdminBookingListRow,
  BOOKING_STATUSES,
  borrowerNameOf,
  formatCents,
  formatParisDate,
  formatParisDateTime,
} from '../adminBookingListRow'
import { BOOKING_LIST_CONFIG as config } from '../bookingListConfig'

describe('the bookings list config', () => {
  itRendersTheDefinition(config, definition)

  it('opens on the empty spec', () => {
    expect(config.defaultViews[0].spec).toEqual({})
    expect(initialViewOf(config, {})).toBeNull()
  })

  it('offers every status the server knows, in its order', () => {
    const server = definition.fields.find(({ key }) => key === 'status')
    expect([...BOOKING_STATUSES]).toEqual(server?.choices)
  })

  it('tiles the status, canceled and rejected together', () => {
    expect(config.tiles?.fields).toEqual(['status'])
    const canceled = config.tiles?.tiles.find(({ id }) => id === 'canceled')
    expect(canceled?.filters).toEqual([
      { field: 'status', op: 'in', values: ['canceled', 'rejected'] },
    ])
    // Every status is reachable from a tile.
    const tiled = config.tiles!.tiles.flatMap(({ filters }) =>
      filters.flatMap(({ values }) => values)
    )
    expect([...tiled].sort()).toEqual([...BOOKING_STATUSES].sort())
  })

  it('never shows overdue as a row value, which only the server computes', () => {
    const overdue = fieldOf(config, 'overdue')
    expect(overdue?.value).toBeUndefined()
    expect(overdue?.column).toBeUndefined()
    expect(overdue?.groupable).toBeFalsy()
  })

  it('has no row action: the admin reads, never changes a booking', () => {
    expect(config.rowActions).toEqual([])
  })

  it('does not filter the price, stored in cents', () => {
    expect(fieldOf(config, 'price')?.ops).toEqual([])
    expect(fieldOf(config, 'price')?.sortable).toBe(true)
  })
})

describe('the booking row helpers', () => {
  it('writes cents as euros', () => {
    expect(formatCents(1250).replace(/\s/g, ' ')).toBe('12,50 €')
    expect(formatCents(0).replace(/\s/g, ' ')).toBe('0,00 €')
    expect(formatCents(null)).toBe('—')
  })

  it('writes dates in Europe/Paris, whatever the browser', () => {
    // 23:30 UTC on 30 November is already 1 December in Paris.
    expect(formatParisDate('2026-11-30T23:30:00+00:00')).toBe('01/12/2026')
    expect(formatParisDateTime('2026-07-01T10:05:00+00:00')).toBe(
      '01/07/2026 12:05'
    )
    expect(formatParisDate(null)).toBe('—')
    expect(formatParisDate('nonsense')).toBe('—')
  })

  it('names the borrower by first and last name', () => {
    const row = {
      user: { id: '1', firstname: 'Marion', lastname: 'Dupont', fullname: 'x' },
    } as AdminBookingListRow
    expect(borrowerNameOf(row)).toBe('Marion Dupont')
    expect(borrowerNameOf({} as AdminBookingListRow)).toBeUndefined()
  })
})
