import { act, fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { NuqsTestingAdapter, type UrlUpdateEvent } from 'nuqs/adapters/testing'
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'

import { render } from '@/test-utils'

import { useTrackedSearchParams } from '../../useTrackedSearchParams'
import { DatesFacet } from '../DatesFacet'
import { QUANTITY_DELAY, QuantityFacet } from '../QuantityFacet'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    i18n: { language: 'fr' },
    t: (key: string, options?: Record<string, unknown>) =>
      options && Object.keys(options).length > 0
        ? `${key}:${Object.values(options).join(',')}`
        : key,
  }),
}))
vi.mock('@/hooks/useTracking', () => ({
  useTracking: () => ({ captureEvent: vi.fn() }),
}))

// A Wednesday: this weekend is 13–14 June, the next one 20–21 June.
const NOW = new Date(2026, 5, 10, 9, 30)

const Harness = () => {
  const [state, updateSearch] = useTrackedSearchParams()

  return (
    <>
      <DatesFacet state={state} updateSearch={updateSearch} now={NOW} />
      <QuantityFacet state={state} updateSearch={updateSearch} />
    </>
  )
}

const renderFacets = (search: string) => {
  const onUrlUpdate = vi.fn<(event: UrlUpdateEvent) => void>()
  render(
    <NuqsTestingAdapter
      searchParams={search}
      onUrlUpdate={onUrlUpdate}
      hasMemory
    >
      <Harness />
    </NuqsTestingAdapter>
  )
  const lastUrl = async () => {
    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    return (onUrlUpdate.mock.calls.at(-1)?.[0] as UrlUpdateEvent).searchParams
  }

  return { lastUrl, onUrlUpdate }
}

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
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

const KEY = 'pooling.search.v2.facets.dates'

const field = () => screen.getByTestId('search-facet-dates')
const calendar = () =>
  screen.getByRole('application', { name: `${KEY}.calendar` })
/** A cell of the calendar: a day (`2026-06-14`), a month (`6`) or a year (`2027`). */
const day = (value: string) => {
  const cell = document.querySelector(
    `[data-part="table-cell-trigger"][data-value="${value}"]:not([data-outside-range])`
  )
  if (!(cell instanceof HTMLElement)) {
    throw new Error(`No cell ${value} in the calendar`)
  }

  return cell
}
const button = (name: string) => screen.getByRole('button', { name })

const openCalendar = async () => {
  await userEvent.click(field())
  await waitFor(() => expect(calendar()).toBeVisible())
}

describe('DatesFacet', () => {
  it('sums up the dates of the URL and says the results are not filtered', () => {
    renderFacets('?from=2026-06-14&to=2026-06-15')

    expect(field()).toHaveTextContent('14 → 15 juin')
    expect(field()).toHaveAccessibleName('14 → 15 juin')
    expect(field()).toHaveAccessibleDescription(`${KEY}.help`)
  })

  it('invites to choose dates when there are none', () => {
    renderFacets('')

    expect(field()).toHaveTextContent(`${KEY}.placeholder`)
    expect(screen.queryByRole('application')).not.toBeInTheDocument()
  })

  it('opens a calendar whose past days cannot be picked', async () => {
    renderFacets('')

    await openCalendar()

    expect(field()).toHaveAttribute('aria-expanded', 'true')
    expect(day('2026-06-09')).toHaveAttribute('aria-disabled', 'true')
    expect(day('2026-06-10')).not.toHaveAttribute('aria-disabled')
  })

  it('applies a start and an end picked in the calendar, keeping the page', async () => {
    const { lastUrl, onUrlUpdate } = renderFacets('?page=3')

    await openCalendar()
    await userEvent.click(day('2026-06-14'))
    await userEvent.click(day('2026-06-20'))
    // A draft until applied.
    expect(onUrlUpdate).not.toHaveBeenCalled()
    await userEvent.click(button(`${KEY}.apply`))

    const url = await lastUrl()
    expect(url.get('from')).toBe('2026-06-14')
    expect(url.get('to')).toBe('2026-06-20')
    expect(url.get('page')).toBe('3')
    await waitFor(() =>
      expect(screen.queryByRole('application')).not.toBeInTheDocument()
    )
    expect(field()).toHaveTextContent('14 → 20 juin')
  })

  it('makes a single day the start and the end', async () => {
    const { lastUrl } = renderFacets('')

    await openCalendar()
    await userEvent.click(day('2026-06-14'))
    await userEvent.click(button(`${KEY}.apply`))

    const url = await lastUrl()
    expect(url.get('from')).toBe('2026-06-14')
    expect(url.get('to')).toBe('2026-06-14')
  })

  it('bounds the end to 366 days after the start', async () => {
    renderFacets('')

    await openCalendar()
    await userEvent.click(day('2026-06-14'))
    // June 2027 is reached through the month then the year view.
    await userEvent.click(button(`${KEY}.pickMonth`))
    await userEvent.click(button(`${KEY}.pickYear`))
    await userEvent.click(day('2027'))
    await userEvent.click(day('6'))

    expect(day('2027-06-14')).not.toHaveAttribute('aria-disabled')
    expect(day('2027-06-15')).toHaveAttribute('aria-disabled', 'true')
  })

  it('clears the dates from the calendar', async () => {
    const { lastUrl } = renderFacets('?from=2026-06-14&to=2026-06-15')

    await openCalendar()
    expect(day('2026-06-14')).toHaveAttribute('data-selected')
    await userEvent.click(button(`${KEY}.clear`))

    const url = await lastUrl()
    expect(url.get('from')).toBeNull()
    expect(url.get('to')).toBeNull()
    expect(field()).toHaveTextContent(`${KEY}.placeholder`)
  })

  it('forgets a draft when the calendar is closed with Escape', async () => {
    const { onUrlUpdate } = renderFacets('?from=2026-06-14&to=2026-06-15')

    await openCalendar()
    await userEvent.click(day('2026-06-20'))
    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByRole('application')).not.toBeInTheDocument()
    )
    expect(onUrlUpdate).not.toHaveBeenCalled()
    expect(field()).toHaveTextContent('14 → 15 juin')

    // Reopened, the calendar shows the dates of the URL, not the draft.
    await openCalendar()
    expect(day('2026-06-15')).toHaveAttribute('data-selected')
    expect(day('2026-06-20')).not.toHaveAttribute('data-selected')
  })

  it('says so past the 366 days', () => {
    renderFacets('?from=2026-06-01&to=2027-12-01')

    expect(screen.getByRole('status')).toHaveTextContent(`${KEY}.tooLong:366`)
    expect(field()).toHaveAccessibleDescription(
      `${KEY}.tooLong:366 ${KEY}.help`
    )
  })

  it('says nothing about the limit within it', () => {
    renderFacets('?from=2026-06-01&to=2026-06-15')

    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('picks this weekend, then flexible dates clear them', async () => {
    const { lastUrl } = renderFacets('')

    const weekend = button(`${KEY}.weekend`)
    expect(weekend).toHaveAttribute('aria-pressed', 'false')
    await userEvent.click(weekend)

    let url = await lastUrl()
    expect(url.get('from')).toBe('2026-06-13')
    expect(url.get('to')).toBe('2026-06-14')
    expect(weekend).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(button(`${KEY}.flexible`))
    url = await lastUrl()
    expect(url.get('from')).toBeNull()
    expect(url.get('to')).toBeNull()
  })

  it('picks next weekend and the next 7 days', async () => {
    const { lastUrl } = renderFacets('')

    await userEvent.click(button(`${KEY}.nextWeekend`))
    let url = await lastUrl()
    expect(url.get('from')).toBe('2026-06-20')
    expect(url.get('to')).toBe('2026-06-21')
    expect(button(`${KEY}.nextWeekend`)).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(button(`${KEY}.nextSevenDays`))
    url = await lastUrl()
    expect(url.get('from')).toBe('2026-06-10')
    expect(url.get('to')).toBe('2026-06-16')
    expect(button(`${KEY}.nextWeekend`)).toHaveAttribute(
      'aria-pressed',
      'false'
    )
  })

  it('opens the calendar within the mobile sheet', async () => {
    render(
      <NuqsTestingAdapter searchParams="">
        <div data-scope="drawer" data-part="content" data-testid="sheet">
          <Harness />
        </div>
      </NuqsTestingAdapter>
    )

    await openCalendar()

    // Inside the drawer, the calendar stays within its focus trap.
    expect(screen.getByTestId('sheet')).toContainElement(calendar())
  })

  it('opens the calendar in the body outside of a sheet', async () => {
    renderFacets('')

    await openCalendar()

    expect(
      calendar().closest('[data-part="content"][data-scope="drawer"]')
    ).toBeNull()
  })

  it('offers flexible dates only when dates are set', () => {
    renderFacets('')

    expect(button(`${KEY}.flexible`)).toBeDisabled()
  })
})

describe('QuantityFacet', () => {
  const field = () =>
    screen.getByRole('spinbutton', {
      name: 'pooling.search.v2.facets.quantity.input',
    })

  it('counts units by default, one being the default quantity', () => {
    renderFacets('')

    expect(field()).toHaveValue('1')
    expect(field()).toHaveAccessibleDescription(
      'pooling.search.v2.facets.quantity.units:1'
    )
  })

  it('counts units whatever the categories picked', () => {
    renderFacets('?cat=chaises,tables&qty=40')

    expect(field()).toHaveValue('40')
    expect(field()).toHaveAccessibleDescription(
      'pooling.search.v2.facets.quantity.units:40'
    )
  })

  it('steps the quantity into the URL, one unit leaving it', async () => {
    const { lastUrl } = renderFacets('?qty=2')

    await userEvent.click(screen.getByRole('button', { name: /decrement/i }))
    expect((await lastUrl()).get('qty')).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: /increment/i }))
    await waitFor(async () => expect((await lastUrl()).get('qty')).toBe('2'))
  })

  it('applies the quantity once the stepping pauses, not on each step', async () => {
    const { lastUrl, onUrlUpdate } = renderFacets('')
    const increment = screen.getByRole('button', { name: /increment/i })

    await userEvent.click(increment)
    await userEvent.click(increment)
    await userEvent.click(increment)
    await waitFor(() => expect(field()).toHaveValue('4'))
    expect(onUrlUpdate).not.toHaveBeenCalled()

    expect((await lastUrl()).get('qty')).toBe('4')
    expect(onUrlUpdate).toHaveBeenCalledTimes(1)
  })

  describe('when the field is left', () => {
    // Every timeout — the quantity's pause and nuqs' URL throttle — runs on the test's clock,
    // so what reaches the URL is read after advancing that clock, not within a real-time
    // budget: such a budget raced the throttle and failed on loaded CI runners. The clock still
    // follows real time, so the stepper's own timeouts never stall the typing.
    beforeEach(() => {
      vi.useFakeTimers({
        toFake: ['setTimeout', 'clearTimeout'],
        shouldAdvanceTime: true,
      })
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    const lastQty = (
      onUrlUpdate: ReturnType<typeof renderFacets>['onUrlUpdate']
    ) => onUrlUpdate.mock.calls.at(-1)?.[0].searchParams.get('qty')

    it('applies a typed quantity at once', async () => {
      const { onUrlUpdate } = renderFacets('')

      await userEvent.clear(field())
      await userEvent.type(field(), '40')
      fireEvent.blur(field())
      // Less than the pause: what reaches the URL comes from leaving the field.
      await act(() => vi.advanceTimersByTimeAsync(QUANTITY_DELAY - 100))

      expect(lastQty(onUrlUpdate)).toBe('40')
    })

    it('applies the typed quantity even when the pause passed between the keystrokes', async () => {
      const { onUrlUpdate } = renderFacets('')

      await userEvent.clear(field())
      await userEvent.type(field(), '4')
      await act(() => vi.advanceTimersByTimeAsync(QUANTITY_DELAY + 50))
      expect(lastQty(onUrlUpdate)).toBe('4')

      await userEvent.type(field(), '0')
      fireEvent.blur(field())
      await act(() => vi.advanceTimersByTimeAsync(QUANTITY_DELAY - 100))

      expect(lastQty(onUrlUpdate)).toBe('40')
    })
  })
})
