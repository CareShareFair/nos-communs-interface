import { describe, expect, it } from 'vitest'

import {
  apiRuleToRescheduleState,
  buildIsoDate,
  configToRecurrenceInput,
  extractTimePart,
  pad,
  resolveDraftEndDate,
  toDateString,
} from './bookingRescheduleUtils'

describe('bookingRescheduleUtils', () => {
  describe('toDateString', () => {
    it('should extract date part from ISO string', () => {
      expect(toDateString('2026-06-10T15:47:00Z')).toBe('2026-06-10')
      expect(toDateString('2026-06-10')).toBe('2026-06-10')
    })
  })

  describe('extractTimePart', () => {
    it('should return null if no date provided', () => {
      expect(extractTimePart(null)).toBeNull()
      expect(extractTimePart(undefined)).toBeNull()
    })

    it('should return null if no time part exists', () => {
      expect(extractTimePart('2026-06-10')).toBeNull()
    })

    it('should return null if time is 00:00', () => {
      expect(extractTimePart('2026-06-10T00:00:00')).toBeNull()
    })

    it('should extract formatted time', () => {
      expect(extractTimePart('2026-06-10T15:47:00Z')).toBe('15:00') // Based on implementation it splits and pads the hour
      expect(extractTimePart('2026-06-10T08:30:00')).toBe('08:00')
    })
  })

  describe('buildIsoDate', () => {
    it('should return date if no time provided', () => {
      expect(buildIsoDate('2026-06-10', null)).toBe('2026-06-10')
    })

    it('should append time to date', () => {
      expect(buildIsoDate('2026-06-10', '15:00')).toBe('2026-06-10T15:00:00')
    })
  })

  describe('pad', () => {
    it('should pad numbers less than 10', () => {
      expect(pad(5)).toBe('05')
      expect(pad(9)).toBe('09')
    })

    it('should not pad numbers 10 or greater', () => {
      expect(pad(10)).toBe('10')
      expect(pad(15)).toBe('15')
    })
  })

  describe('apiRuleToRescheduleState', () => {
    it('should return default state for null rule', () => {
      const result = apiRuleToRescheduleState(null)
      expect(result.isRecurring).toBe(false)
      expect(result.firstOccurrenceEnd).toBeNull()
    })

    it('should parse valid rule object', () => {
      const result = apiRuleToRescheduleState({
        intervalUnit: 'week',
        intervalValue: 2,
        weekdays: ['monday', 'wednesday'],
        occurrenceCount: 10,
        firstOccurrenceEndDate: '2026-06-10',
      })
      expect(result.isRecurring).toBe(true)
      expect(result.config.intervalUnit).toBe('week')
      expect(result.config.intervalValue).toBe(2)
      expect(result.config.weekdays).toEqual(['monday', 'wednesday'])
      expect(result.config.occurrenceCount).toBe(10)
      expect(result.firstOccurrenceEnd).toBe('2026-06-10')
    })
  })

  describe('resolveDraftEndDate', () => {
    // Day mode (range): the SmartCalendar completes the range on the second click
    // ONLY while its endDate is null. Collapsing end onto start after the first
    // click makes the calendar think the selection is complete and restart it,
    // so the user can never pick more than one day.
    it('keeps the raw end (null) after the first click in range mode', () => {
      expect(resolveDraftEndDate('range', false, '2026-06-10', null)).toBeNull()
    })

    it('keeps the completed range on the second click in range mode', () => {
      expect(
        resolveDraftEndDate('range', false, '2026-06-10', '2026-06-14')
      ).toBe('2026-06-14')
    })

    it('collapses end onto start in single (hour) mode', () => {
      expect(resolveDraftEndDate('single', false, '2026-06-10', null)).toBe(
        '2026-06-10'
      )
      expect(
        resolveDraftEndDate('single', false, '2026-06-10', '2026-06-14')
      ).toBe('2026-06-10')
    })

    it('collapses end onto start when recurring (calendar never completes the range itself)', () => {
      expect(resolveDraftEndDate('range', true, '2026-06-10', null)).toBe(
        '2026-06-10'
      )
    })
  })

  describe('configToRecurrenceInput', () => {
    it('should generate input from config (count mode)', () => {
      const result = configToRecurrenceInput({
        intervalUnit: 'week',
        intervalValue: 1,
        weekdays: ['friday'],
        monthlyMode: 'same_date',
        endMode: 'count',
        until: null,
        occurrenceCount: 5,
      })
      expect(result).toEqual({
        recurrenceIntervalUnit: 'week',
        recurrenceIntervalValue: 1,
        recurrenceWeekdays: ['friday'],
        occurrenceCount: 5,
      })
    })

    it('should generate input from config (until mode)', () => {
      const result = configToRecurrenceInput({
        intervalUnit: 'month',
        intervalValue: 1,
        weekdays: [],
        monthlyMode: 'same_date',
        endMode: 'until',
        until: '2026-12-31',
        occurrenceCount: 4,
      })
      expect(result).toEqual({
        recurrenceIntervalUnit: 'month',
        recurrenceIntervalValue: 1,
        recurrenceMonthlyMode: 'same_date',
        until: '2026-12-31',
      })
    })
  })
})
