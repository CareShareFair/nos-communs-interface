import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { render } from '@/test-utils'
import { defaultRecurrenceConfig } from '@/utils/recurrence'

import { RecurrenceFields } from '../RecurrenceFields'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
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

describe('the weekdays of a weekly recurrence (COM-274)', () => {
  // 2026-10-20 is a Tuesday: the period covers Tuesday and Wednesday.
  const renderFields = () => {
    const onChange = vi.fn()
    render(
      <RecurrenceFields
        config={defaultRecurrenceConfig}
        onChange={onChange}
        startDate="2026-10-20"
        endDate="2026-10-21"
      />
    )
    return { onChange }
  }

  it('names each day in full and tells which ones are on', () => {
    renderFields()

    expect(
      screen.getByRole('button', {
        name: 'pooling.booking.recurrence.day.full.tuesday',
      })
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', {
        name: 'pooling.booking.recurrence.day.full.friday',
      })
    ).toHaveAttribute('aria-pressed', 'false')
  })

  it('adds a day to those of the period', async () => {
    const { onChange } = renderFields()

    await userEvent.click(
      screen.getByRole('button', {
        name: 'pooling.booking.recurrence.day.full.friday',
      })
    )

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        weekdays: ['tuesday', 'wednesday', 'friday'],
      })
    )
  })
})
