import type { DriveStep } from 'driver.js'
import type { TFunction } from 'i18next'

import { communityDashboardDataTourSelector } from './dataTourSelector'

const tourSel = communityDashboardDataTourSelector

export function buildCommunityDashboardDriveSteps(t: TFunction): DriveStep[] {
  return [
    {
      element: tourSel('stats'),
      popover: {
        title: t('productTour.communityDashboardWelcome.stats.title'),
        description: t(
          'productTour.communityDashboardWelcome.stats.description'
        ),
        side: 'bottom',
      },
    },
    {
      element: tourSel('periodSelector'),
      popover: {
        title: t('productTour.communityDashboardWelcome.periodSelector.title'),
        description: t(
          'productTour.communityDashboardWelcome.periodSelector.description'
        ),
        side: 'bottom',
      },
    },
    {
      element: tourSel('bookings'),
      popover: {
        title: t('productTour.communityDashboardWelcome.bookings.title'),
        description: t(
          'productTour.communityDashboardWelcome.bookings.description'
        ),
        side: 'left',
      },
    },
    {
      element: tourSel('fleet'),
      popover: {
        title: t('productTour.communityDashboardWelcome.fleet.title'),
        description: t(
          'productTour.communityDashboardWelcome.fleet.description'
        ),
        side: 'left',
      },
    },
    {
      element: tourSel('alerts'),
      popover: {
        title: t('productTour.communityDashboardWelcome.alerts.title'),
        description: t(
          'productTour.communityDashboardWelcome.alerts.description'
        ),
        side: 'left',
      },
    },
  ]
}
