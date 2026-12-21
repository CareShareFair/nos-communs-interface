import { format, isSameDay, isSameMonth, isSameYear } from 'date-fns'
import { TFunction } from 'i18next'

import { dateFnsLocaleByAppLocale } from '@/utils/date'

export const datePeriodText = (
  startDate: string,
  endDate: string,
  t: TFunction<'translation', undefined>,
  locale: string
) => {
  const start = new Date(startDate)
  const end = new Date(endDate)

  const dateLocale = dateFnsLocaleByAppLocale(locale)

  const hasTime = startDate.includes('T') && !startDate.endsWith('T00:00:00')

  if (!isSameDay(start, end)) {
    let params = {
      startDate: format(start, 'PPP', { locale: dateLocale }),
      endDate: format(end, 'PPP', { locale: dateLocale }),
    }

    if (isSameYear(start, end)) {
      params = {
        ...params,
        startDate: format(start, 'd MMMM', { locale: dateLocale }),
      }

      if (isSameMonth(start, end)) {
        params = {
          ...params,
          startDate: format(start, 'd', { locale: dateLocale }),
        }
      }
    }

    return t('pooling.show.booking.summary.periodItem.range.label', params)
  }

  if (hasTime) {
    const startHour = format(start, 'p', { locale: dateLocale })
    const endHour = format(end, 'p', { locale: dateLocale })
    if (startHour !== endHour) {
      return t(
        'pooling.show.booking.summary.periodItem.singleDayWithTime.label',
        {
          day: format(start, 'PPP', { locale: dateLocale }),
          startTime: startHour,
          endTime: endHour,
        }
      )
    }
  }

  return t('pooling.show.booking.summary.periodItem.singleDay.label', {
    day: format(start, 'PPP', { locale: dateLocale }),
  })
}
