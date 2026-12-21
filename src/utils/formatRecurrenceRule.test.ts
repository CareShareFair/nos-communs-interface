import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import {
  formatRecurrenceConfig,
  formatRecurrenceRule,
} from './formatRecurrenceRule'

const tMock: TFunction = ((key: string, options?: any) => {
  if (key === 'pooling.booking.recurrence.format.everyWeekdayList') {
    return `chaque ${options.days}`
  }
  if (key === 'pooling.booking.recurrence.format.everyNWeeksWeekdayList') {
    return `toutes les ${options.count} semaines, ${options.days}`
  }
  if (key === 'pooling.booking.recurrence.format.everyWeekday') {
    return `chaque ${options.day}`
  }
  if (key === 'pooling.booking.recurrence.format.everyWeek') {
    return 'toutes les semaines'
  }
  if (key === 'pooling.booking.recurrence.format.everyNWeeks') {
    return `toutes les ${options.count} semaines`
  }
  if (key === 'pooling.booking.recurrence.format.sentenceWithUntil') {
    return `Répète ${options.freq}, du ${options.startDate} au ${options.endDate}`
  }
  if (key === 'pooling.booking.recurrence.format.sentenceWithCount') {
    return `Répète ${options.freq}, ${options.count} fois, du ${options.startDate}`
  }
  if (key === 'pooling.booking.recurrence.format.listConjunction') {
    return 'et'
  }
  return key
}) as unknown as TFunction

describe('formatRecurrenceRule', () => {
  it('formats weekly recurrence with multiple weekdays', () => {
    const rule = {
      intervalUnit: 'week',
      intervalValue: 1,
      weekdays: ['saturday', 'sunday'],
    }
    const result = formatRecurrenceRule(rule, '2026-09-05', 'fr', tMock)
    expect(result).toBe('chaque samedi et dimanche')
  })

  it('formats weekly recurrence with a single weekday in weekdays array', () => {
    const rule = {
      intervalUnit: 'week',
      intervalValue: 1,
      weekdays: ['saturday'],
    }
    const result = formatRecurrenceRule(rule, '2026-09-05', 'fr', tMock)
    expect(result).toBe('chaque samedi')
  })

  it('formats weekly recurrence with empty weekdays using fallback start date', () => {
    const rule = {
      intervalUnit: 'week',
      intervalValue: 1,
      weekdays: [],
    }
    // September 5, 2026 is a Saturday
    const result = formatRecurrenceRule(rule, '2026-09-05', 'fr', tMock)
    expect(result).toBe('chaque samedi')
  })

  it('formats weekly recurrence with interval value > 1', () => {
    const rule = {
      intervalUnit: 'week',
      intervalValue: 2,
      weekdays: ['monday', 'wednesday'],
    }
    const result = formatRecurrenceRule(rule, '2026-09-05', 'fr', tMock)
    expect(result).toBe('toutes les 2 semaines, lundi et mercredi')
  })
})

describe('formatRecurrenceConfig', () => {
  it('formats full config with until end mode', () => {
    const config = {
      intervalUnit: 'week' as const,
      intervalValue: 1,
      weekdays: ['saturday', 'sunday'] as any[],
      monthlyMode: 'same_date' as const,
      endMode: 'until' as const,
      until: '2026-09-26',
      occurrenceCount: 4,
    }
    const result = formatRecurrenceConfig(config, '2026-09-05', 'fr', tMock)
    expect(result).toBe(
      'Répète chaque samedi et dimanche, du 5 sept. 2026 au 26 sept. 2026'
    )
  })
})
