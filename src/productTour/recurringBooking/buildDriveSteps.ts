import type { DriveStep } from 'driver.js'
import type { TFunction } from 'i18next'

import { recurringBookingDataTourSelector } from './dataTourSelector'

export function buildRecurringBookingDriveSteps(t: TFunction): DriveStep[] {
  return [
    {
      element: recurringBookingDataTourSelector('typeSelector'),
      popover: {
        title: t('productTour.recurringBooking.typeSelector.title'),
        description: t('productTour.recurringBooking.typeSelector.description'),
        side: 'left',
      },
    },
    {
      element: recurringBookingDataTourSelector('configFields'),
      popover: {
        title: t('productTour.recurringBooking.configFields.title'),
        description: t('productTour.recurringBooking.configFields.description'),
        side: 'left',
      },
    },
    {
      element: recurringBookingDataTourSelector('calendarArea'),
      popover: {
        title: t('productTour.recurringBooking.calendarArea.title'),
        description: t('productTour.recurringBooking.calendarArea.description'),
        side: 'right',
      },
    },
  ]
}
