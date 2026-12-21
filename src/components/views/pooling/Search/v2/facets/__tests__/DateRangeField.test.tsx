import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'

import { DateRangeField } from '../DateRangeField'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
}))

const KEY = 'pooling.search.v2.facets.dates'

/** Whether the breakpoints from `md` up match: two months side by side then. */
let wide = false

beforeAll(() => {
  // The calendar follows its anchor.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: wide,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

afterEach(() => {
  wide = false
})

const renderField = (from: string | null = null, to: string | null = null) => {
  const onApply = vi.fn()
  render(
    <DateRangeField
      from={from}
      to={to}
      min="2026-06-10"
      describedBy="help"
      onApply={onApply}
    />
  )

  return { onApply }
}

const button = (name: string) => screen.getByRole('button', { name })
/** A day of the calendar, by its translated accessible name. */
const day = (state: string, date: string) =>
  button(`${KEY}.day.${state}:${date}`)

const openCalendar = async () => {
  await userEvent.click(screen.getByTestId('search-facet-dates'))
  await waitFor(() =>
    expect(
      screen.getByRole('application', { name: `${KEY}.calendar` })
    ).toBeVisible()
  )
}

describe('DateRangeField', () => {
  it('names each day in the language of the interface, with its state', async () => {
    renderField()
    await openCalendar()

    expect(day('unavailable', 'mardi 9 juin 2026')).toHaveAttribute(
      'aria-disabled',
      'true'
    )
    await userEvent.click(day('choose', 'dimanche 14 juin 2026'))
    expect(day('rangeStart', 'dimanche 14 juin 2026')).toBeInTheDocument()
    await userEvent.click(day('choose', 'samedi 20 juin 2026'))

    expect(day('rangeStart', 'dimanche 14 juin 2026')).toBeInTheDocument()
    expect(day('inRange', 'mercredi 17 juin 2026')).toBeInTheDocument()
    expect(day('rangeEnd', 'samedi 20 juin 2026')).toBeInTheDocument()
  })

  it('names the previous and next buttons after the step of each view', async () => {
    renderField()
    await openCalendar()

    expect(button(`${KEY}.previousMonth`)).toBeInTheDocument()
    expect(button(`${KEY}.nextMonth`)).toBeInTheDocument()

    await userEvent.click(button(`${KEY}.pickMonth`))
    expect(button(`${KEY}.previousYear`)).toBeInTheDocument()
    expect(button(`${KEY}.nextYear`)).toBeInTheDocument()

    await userEvent.click(button(`${KEY}.pickYear`))
    expect(button(`${KEY}.previousDecade`)).toBeInTheDocument()
    expect(button(`${KEY}.nextDecade`)).toBeInTheDocument()
    // The year view goes no further.
    expect(button(`${KEY}.decade`)).toBeDisabled()
  })

  it('picks a period with the keyboard', async () => {
    const { onApply } = renderField()
    await openCalendar()

    // The focus opens on today; the arrows move it, Enter picks the day.
    await waitFor(() =>
      expect(day('choose', 'mercredi 10 juin 2026')).toHaveFocus()
    )
    await userEvent.keyboard('{ArrowRight}{Enter}')
    // Once the start is picked, the focus moves on to the day after it.
    expect(day('inRange', 'vendredi 12 juin 2026')).toHaveFocus()
    await userEvent.keyboard('{ArrowRight}{Enter}')
    await userEvent.click(button(`${KEY}.apply`))

    expect(onApply).toHaveBeenCalledWith({
      from: '2026-06-11',
      to: '2026-06-13',
    })
  })

  it('draws each day once when two months are side by side', async () => {
    wide = true
    renderField('2026-06-28', '2026-07-02')
    await openCalendar()

    const cells = (value: string) =>
      document.querySelectorAll(
        `[data-part="table-cell-trigger"][data-value="${value}"]`
      )
    // June 29 – 30 end the first table's last week, July 1 – 5 the second's first one.
    expect(screen.getAllByRole('grid')).toHaveLength(2)
    expect(cells('2026-06-29')).toHaveLength(1)
    expect(cells('2026-07-01')).toHaveLength(1)
    expect(day('rangeEnd', 'jeudi 2 juillet 2026')).toBeInTheDocument()
  })
})
