import type { DriveStep } from 'driver.js'
import type { TFunction } from 'i18next'

import { networkDashboardDataTourSelector } from './dataTourSelector'

const tourSel = networkDashboardDataTourSelector

export function buildNetworkDashboardDriveSteps(t: TFunction): DriveStep[] {
  return [
    {
      element: tourSel('stats'),
      popover: {
        title: t('productTour.networkDashboardWelcome.stats.title'),
        description: t('productTour.networkDashboardWelcome.stats.description'),
        side: 'bottom',
      },
    },
    {
      element: tourSel('periodSelector'),
      popover: {
        title: t('productTour.networkDashboardWelcome.periodSelector.title'),
        description: t(
          'productTour.networkDashboardWelcome.periodSelector.description'
        ),
        side: 'bottom',
      },
    },
    {
      element: tourSel('activity'),
      popover: {
        title: t('productTour.networkDashboardWelcome.activity.title'),
        description: t(
          'productTour.networkDashboardWelcome.activity.description'
        ),
        side: 'left',
      },
    },
    {
      element: tourSel('topCommunities'),
      popover: {
        title: t('productTour.networkDashboardWelcome.topCommunities.title'),
        description: t(
          'productTour.networkDashboardWelcome.topCommunities.description'
        ),
        side: 'left',
      },
    },
    {
      element: tourSel('newMembers'),
      popover: {
        title: t('productTour.networkDashboardWelcome.newMembers.title'),
        description: t(
          'productTour.networkDashboardWelcome.newMembers.description'
        ),
        side: 'left',
      },
    },
    {
      element: tourSel('fleet'),
      popover: {
        title: t('productTour.networkDashboardWelcome.fleet.title'),
        description: t('productTour.networkDashboardWelcome.fleet.description'),
        side: 'left',
      },
    },
    {
      element: tourSel('alerts'),
      popover: {
        title: t('productTour.networkDashboardWelcome.alerts.title'),
        description: t(
          'productTour.networkDashboardWelcome.alerts.description'
        ),
        side: 'left',
      },
    },
  ]
}
