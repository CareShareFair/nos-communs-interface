import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { renderWithChakra as render } from '../../list/__tests__/renderWithChakra'
import { decodeListUrl, listUrlParamsFrom } from '../../list/core/urlCodec'
import { readTodayBoard } from '../todayApi'
import { TodayBoard } from '../TodayBoard'
import { signalHref } from '../todayLinks'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.name !== undefined
        ? `${key}:${options.name}`
        : options?.count !== undefined
          ? `${key}:${options.count}`
          : key,
    i18n: { language: 'fr' },
  }),
}))
vi.mock('@/routing', () => ({
  Link: ({
    to,
    children,
    ...rest
  }: { to: string; children: React.ReactNode } & Record<string, unknown>) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))

const board = readTodayBoard({
  signals: [
    {
      key: 'overdueReturns',
      source: 'default',
      viewId: null,
      name: null,
      entity: 'booking',
      spec: {
        v: 1,
        entity: 'booking',
        filters: [{ field: 'overdue', op: 'in', values: ['true'] }],
        sort: [{ field: 'endDate', dir: 'asc' }],
      },
      threshold: 1,
      visibility: null,
      count: 4,
      alert: true,
    },
    {
      key: 'newUsers',
      source: 'default',
      viewId: null,
      name: null,
      entity: 'user',
      spec: {
        v: 1,
        entity: 'user',
        filters: [{ field: 'createdAt', op: 'last', values: ['1d'] }],
      },
      threshold: null,
      visibility: null,
      count: 1200,
      // Not trusted: no threshold, no alert.
      alert: true,
    },
    {
      key: 'view:0193',
      source: 'view',
      viewId: '0193',
      name: 'Comptes désactivés',
      entity: 'user',
      spec: {
        v: 1,
        entity: 'user',
        filters: [{ field: 'enabled', op: 'in', values: ['false'] }],
      },
      threshold: 10,
      visibility: 'team',
      count: 3,
      alert: false,
    },
    {
      key: 'view:0194',
      source: 'view',
      viewId: '0194',
      name: 'Ancienne vue',
      entity: 'user',
      spec: { v: 1, entity: 'user' },
      threshold: 1,
      visibility: 'private',
      count: null,
      alert: false,
      error: 'invalid_spec',
    },
    { key: 'broken', entity: 'planet' },
  ],
  omitted: 2,
})

describe('readTodayBoard', () => {
  it('keeps the readable signals and recomputes the alerts', () => {
    expect(board.signals.map(({ key }) => key)).toEqual([
      'overdueReturns',
      'newUsers',
      'view:0193',
      'view:0194',
    ])
    expect(board.signals.map(({ alert }) => alert)).toEqual([
      true,
      false,
      false,
      false,
    ])
    expect(board.signals[3].error).toBe('invalid_spec')
    expect(board.omitted).toBe(2)
  })
})

describe('signalHref', () => {
  it('opens the list with the spec applied, and points at a watched view', () => {
    const overdue = signalHref(board.signals[0])
    expect(overdue.startsWith('/admin/bookings?')).toBe(true)
    const decoded = decodeListUrl(
      'booking',
      listUrlParamsFrom(new URLSearchParams(overdue.split('?')[1]))
    )
    expect(decoded.spec.filters).toEqual([
      { field: 'overdue', op: 'in', values: ['true'] },
    ])
    expect(decoded.spec.sort).toEqual([{ field: 'endDate', dir: 'asc' }])

    const view = signalHref(board.signals[2])
    expect(view.startsWith('/admin/users?')).toBe(true)
    expect(new URLSearchParams(view.split('?')[1]).get('view')).toBe('0193')
  })
})

describe('TodayBoard', () => {
  it('shows a tile per signal with its count, its alert and its link', () => {
    render(
      <TodayBoard
        board={board}
        loading={false}
        failed={false}
        onRetry={vi.fn()}
      />
    )
    const overdue = screen.getByRole('link', {
      name: 'admin:today.open:admin:today.signals.overdueReturns',
    })
    expect(overdue).toHaveAttribute('href', signalHref(board.signals[0]))
    expect(overdue).toHaveTextContent('4')
    expect(overdue).toHaveTextContent('admin:today.alert')

    const users = screen.getByTestId('today-signal-newUsers')
    expect(users.textContent).toMatch(/1\s?200/)
    expect(users).not.toHaveTextContent('admin:today.alert')

    const team = screen.getByRole('link', {
      name: 'admin:today.open:Comptes désactivés',
    })
    expect(team).toHaveTextContent('admin:today.threshold')
    expect(screen.getByLabelText('admin:today.team')).toBeInTheDocument()

    expect(screen.getByTestId('today-signal-view:0194')).toHaveTextContent(
      'admin:today.invalid'
    )
    expect(screen.getByText(/admin:today.omitted:2/)).toBeInTheDocument()
  })

  it('offers to try again when the signals could not be read', async () => {
    const onRetry = vi.fn()
    render(<TodayBoard board={null} loading={false} failed onRetry={onRetry} />)
    expect(screen.getByRole('alert')).toHaveTextContent('admin:today.error')
    await userEvent.click(
      screen.getByRole('button', { name: 'admin:today.retry' })
    )
    expect(onRetry).toHaveBeenCalled()
  })
})
