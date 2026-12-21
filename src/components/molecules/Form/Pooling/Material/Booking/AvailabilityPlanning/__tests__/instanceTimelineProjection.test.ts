import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  buildOwnerUnavailabilityBlockRect,
  buildTimelineSegmentsForMonth,
  getSegmentForCell,
  isDayBlockedForInstance,
  isGridRectangleAllFree,
  isInstanceEligibleForOwnerUnavailableDialog,
  isInstanceFreeInRange,
  isRectValidForOwnerEdit,
  minEditableDayIndexInMonth,
  monthDayKeys,
  normalizeGridRectIndices,
  parseLocalDay,
  pickRectangleInstanceSelection,
  segmentKindForBooking,
} from '../instanceTimelineProjection'

describe('instanceTimelineProjection', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('minEditableDayIndexInMonth points to today in current month', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2025, 2, 15, 12, 0, 0))
    const keys = monthDayKeys(2025, 2)
    expect(minEditableDayIndexInMonth(keys)).toBe(14)
  })

  it('minEditableDayIndexInMonth returns length when whole month is past', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 0, 1, 12, 0, 0))
    const keys = monthDayKeys(2025, 2)
    expect(minEditableDayIndexInMonth(keys)).toBe(keys.length)
  })

  it('monthDayKeys returns correct count for February non-leap', () => {
    const keys = monthDayKeys(2025, 1)
    expect(keys).toHaveLength(28)
    expect(keys[0]).toBe('2025-02-01')
    expect(keys[27]).toBe('2025-02-28')
  })

  it('parseLocalDay parses date part only', () => {
    const d = parseLocalDay('2025-06-15T00:00:00Z')
    expect(d.getFullYear()).toBe(2025)
    expect(d.getMonth()).toBe(5)
    expect(d.getDate()).toBe(15)
  })

  it('segmentKindForBooking uses ownerUnavailability flag when set', () => {
    expect(
      segmentKindForBooking(
        {
          id: 'b1',
          status: 'confirmed',
          ownerUnavailability: true,
          user: { id: 'u2' },
          periods: [],
        },
        'u1'
      )
    ).toBe('owner_unavailable')
    expect(
      segmentKindForBooking(
        {
          id: 'b1',
          status: 'confirmed',
          ownerUnavailability: false,
          user: { id: 'u1' },
          periods: [],
        },
        'u1'
      )
    ).toBe('reservation')
  })

  it('segmentKindForBooking falls back to current user when flag unset', () => {
    expect(
      segmentKindForBooking(
        { id: 'b1', status: 'confirmed', user: { id: 'u1' }, periods: [] },
        'u1'
      )
    ).toBe('owner_unavailable')
    expect(
      segmentKindForBooking(
        { id: 'b1', status: 'confirmed', user: { id: 'u2' }, periods: [] },
        'u1'
      )
    ).toBe('reservation')
  })

  it('buildOwnerUnavailabilityBlockRect unions rows and days for a block', () => {
    const dayKeys = monthDayKeys(2025, 2)
    const segments = [
      {
        bookingId: 'b1',
        periodId: 'p1',
        instanceId: 'i0',
        dayKeys: ['2025-03-10', '2025-03-11'],
        kind: 'owner_unavailable' as const,
      },
      {
        bookingId: 'b1',
        periodId: 'p1',
        instanceId: 'i1',
        dayKeys: ['2025-03-10', '2025-03-11'],
        kind: 'owner_unavailable' as const,
      },
    ]
    const rows = [{ id: 'i0' }, { id: 'i1' }]
    const rect = buildOwnerUnavailabilityBlockRect(
      'b1',
      'p1',
      rows,
      dayKeys,
      segments
    )
    expect(rect).toEqual({
      rowMin: 0,
      rowMax: 1,
      dayMin: dayKeys.indexOf('2025-03-10'),
      dayMax: dayKeys.indexOf('2025-03-11'),
    })
  })

  it('isRectValidForOwnerEdit rejects reservations inside rect', () => {
    const dayKeys = monthDayKeys(2025, 2)
    const rows = [{ id: 'i0' }]
    const segments = [
      {
        bookingId: 'b1',
        periodId: 'p1',
        instanceId: 'i0',
        dayKeys: ['2025-03-10'],
        kind: 'owner_unavailable' as const,
      },
      {
        bookingId: 'b2',
        periodId: 'p2',
        instanceId: 'i0',
        dayKeys: ['2025-03-11'],
        kind: 'reservation' as const,
      },
    ]
    const d0 = dayKeys.indexOf('2025-03-10')
    const d1 = dayKeys.indexOf('2025-03-11')
    const rect = { rowMin: 0, rowMax: 0, dayMin: d0, dayMax: d1 }
    expect(
      isRectValidForOwnerEdit(rect, 'b1', 'p1', rows, dayKeys, segments)
    ).toBe(false)
    expect(
      isRectValidForOwnerEdit(
        { rowMin: 0, rowMax: 0, dayMin: d0, dayMax: d0 },
        'b1',
        'p1',
        rows,
        dayKeys,
        segments
      )
    ).toBe(true)
  })

  it('buildTimelineSegmentsForMonth projects instance-linked booking', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b1',
          status: 'confirmed',
          user: { id: 'other' },
          instances: {
            edges: [{ node: { id: '/material_instances/a' } }],
          },
          periods: [
            { id: 'p1', startDate: '2025-03-10', endDate: '2025-03-12' },
          ],
        },
      ],
      2025,
      2,
      'me'
    )
    const instSeg = segments.filter(
      (s) => s.instanceId === '/material_instances/a'
    )
    expect(instSeg).toHaveLength(1)
    expect(instSeg[0].dayKeys).toEqual([
      '2025-03-10',
      '2025-03-11',
      '2025-03-12',
    ])
    expect(instSeg[0].kind).toBe('reservation')
  })

  it('buildTimelineSegmentsForMonth uses aggregate when no instances', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b1',
          status: 'confirmed',
          user: null,
          instances: { edges: [] },
          periods: [
            { id: 'p1', startDate: '2025-03-05', endDate: '2025-03-05' },
          ],
        },
      ],
      2025,
      2,
      undefined
    )
    expect(segments).toHaveLength(1)
    expect(segments[0].instanceId).toBe('__aggregate__')
    expect(segments[0].dayKeys).toEqual(['2025-03-05'])
  })

  it('getSegmentForCell and isDayBlockedForInstance respect aggregate', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b1',
          status: 'confirmed',
          user: null,
          instances: null,
          periods: [
            { id: 'p1', startDate: '2025-04-01', endDate: '2025-04-02' },
          ],
        },
      ],
      2025,
      3,
      undefined
    )
    expect(
      isDayBlockedForInstance('/material_instances/x', '2025-04-01', segments)
    ).toBe(true)
    const seg = getSegmentForCell(
      '/material_instances/x',
      '2025-04-01',
      segments
    )
    expect(seg?.instanceId).toBe('__aggregate__')
  })

  it('isInstanceFreeInRange is false when any day blocked', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b1',
          status: 'confirmed',
          user: null,
          instances: {
            edges: [{ node: { id: 'i1' } }],
          },
          periods: [
            { id: 'p1', startDate: '2025-05-10', endDate: '2025-05-10' },
          ],
        },
      ],
      2025,
      4,
      undefined
    )
    expect(
      isInstanceFreeInRange('i1', '2025-05-09', '2025-05-11', segments)
    ).toBe(false)
    expect(
      isInstanceFreeInRange('i1', '2025-05-11', '2025-05-12', segments)
    ).toBe(true)
  })

  it('isInstanceEligibleForOwnerUnavailableDialog ignores own owner block', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b_own',
          status: 'confirmed',
          ownerUnavailability: true,
          user: null,
          instances: {
            edges: [{ node: { id: 'i1' } }],
          },
          periods: [
            { id: 'p_own', startDate: '2025-05-10', endDate: '2025-05-10' },
          ],
        },
      ],
      2025,
      4,
      undefined
    )
    expect(
      isInstanceFreeInRange('i1', '2025-05-10', '2025-05-10', segments)
    ).toBe(false)
    expect(
      isInstanceEligibleForOwnerUnavailableDialog(
        'i1',
        '2025-05-10',
        '2025-05-10',
        segments,
        'b_own',
        'p_own'
      )
    ).toBe(true)
  })

  it('pickRectangleInstanceSelection keeps only fully free instances', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b1',
          status: 'confirmed',
          user: null,
          instances: {
            edges: [{ node: { id: 'i_busy' } }],
          },
          periods: [
            { id: 'p1', startDate: '2025-06-02', endDate: '2025-06-02' },
          ],
        },
      ],
      2025,
      5,
      undefined
    )
    const dayKeys = monthDayKeys(2025, 5)
    const rows = [{ id: 'i_busy' }, { id: 'i_free' }]
    const d1 = dayKeys.indexOf('2025-06-01')
    const d3 = dayKeys.indexOf('2025-06-03')
    const picked = pickRectangleInstanceSelection(
      rows,
      0,
      d1,
      1,
      d3,
      dayKeys,
      segments
    )
    expect(picked).not.toBeNull()
    expect(picked?.startKey).toBe('2025-06-01')
    expect(picked?.endKey).toBe('2025-06-03')
    expect(picked?.instanceIds).toEqual(['i_free'])
  })

  it('isGridRectangleAllFree is false if any cell blocked', () => {
    const segments = buildTimelineSegmentsForMonth(
      [
        {
          id: 'b1',
          status: 'confirmed',
          user: null,
          instances: { edges: [{ node: { id: 'i1' } }] },
          periods: [
            { id: 'p1', startDate: '2025-07-02', endDate: '2025-07-02' },
          ],
        },
      ],
      2025,
      6,
      undefined
    )
    const dayKeys = monthDayKeys(2025, 6)
    const rows = [{ id: 'i1' }]
    const rect = normalizeGridRectIndices(0, 0, 0, 2, 0, dayKeys.length - 1)
    expect(rect).not.toBeNull()
    expect(isGridRectangleAllFree(rect!, rows, dayKeys, segments)).toBe(false)
    const rectFree = normalizeGridRectIndices(0, 0, 0, 0, 0, dayKeys.length - 1)
    expect(isGridRectangleAllFree(rectFree!, rows, dayKeys, segments)).toBe(
      true
    )
  })
})
