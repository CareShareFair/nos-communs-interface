/** Maps API period type strings to pooling.booking.addons.accessoryPeriodShort.* keys. */
export function accessoryPeriodShortI18nKey(periodType: string): string {
  const p = periodType.toLowerCase().replace(/-/g, '_')
  const map: Record<string, string> = {
    hour: 'hour',
    half_day: 'halfDay',
    day: 'day',
    weekend: 'weekend',
    week: 'week',
    month: 'month',
    year: 'year',
  }
  const k = map[p] ?? 'day'
  return `pooling.booking.addons.accessoryPeriodShort.${k}`
}
