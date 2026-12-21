import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'
import { defaultRecurrenceConfig } from '@/utils/recurrence'

import { BookingTypeSection } from '../BookingTypeSection'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

// The recurrence fields carry date pickers: a stub is enough to know they are shown.
vi.mock('../RecurrenceFields', () => ({
  RecurrenceFields: () => <div data-testid="recurrence-fields" />,
}))
vi.mock('@/utils/formatRecurrenceRule', () => ({
  formatRecurrenceConfig: () => 'every week',
}))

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

const renderSection = (isRecurring: boolean) => {
  const onRecurringChange = vi.fn()
  render(
    <BookingTypeSection
      isRecurring={isRecurring}
      onRecurringChange={onRecurringChange}
      config={defaultRecurrenceConfig}
      onConfigChange={vi.fn()}
      startDate="2026-10-20"
      endDate="2026-10-21"
      onStartDateChange={vi.fn()}
      weekStartsOn={1}
    />
  )
  return { onRecurringChange }
}

describe('the booking type of the period step (COM-274)', () => {
  it('is a plain labelled select, one-off by default', () => {
    renderSection(false)

    const select = screen.getByRole('combobox', {
      name: 'pooling.booking.recurrence.sectionTitle',
    })
    expect(select).toHaveValue('one_off')
    expect(screen.queryByTestId('recurrence-fields')).toBeNull()
  })

  it('switches to a recurring booking', async () => {
    const { onRecurringChange } = renderSection(false)

    await userEvent.selectOptions(
      screen.getByRole('combobox'),
      'pooling.booking.recurrence.type.recurring'
    )

    expect(onRecurringChange).toHaveBeenCalledWith(true)
  })

  it('shows the recurrence fields and their summary once recurring', () => {
    renderSection(true)

    expect(screen.getByTestId('recurrence-fields')).toBeInTheDocument()
    expect(screen.getByText('every week')).toBeInTheDocument()
  })
})
