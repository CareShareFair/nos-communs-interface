import type { DriveStep } from 'driver.js'
import type { TFunction } from 'i18next'

import type { DriverPopoverTexts } from '@/productTour/driverFactory'

import { networkMembersDataTourSelector } from './dataTourSelector'
import { NETWORK_MEMBERS_WELCOME_STEP_INDEX } from './stepIndices'

const STEP = NETWORK_MEMBERS_WELCOME_STEP_INDEX
const tourSel = networkMembersDataTourSelector

export type TourPersistFn = (
  stepIndex: number,
  completed: boolean,
  refetchAfter: boolean
) => void

export type DetachDriverFn = (driver: import('driver.js').Driver) => void

export function buildWelcomeDriveSteps(
  t: TFunction,
  popoverTexts: DriverPopoverTexts,
  actions: {
    persist: TourPersistFn
    detachDriver: DetachDriverFn
    openInvitationModal: () => void
    setTourCursor: (index: number) => void
  }
): DriveStep[] {
  return [
    {
      element: tourSel('invite'),
      disableActiveInteraction: false,
      popover: {
        title: t('productTour.networkMembersWelcome.welcome.title'),
        description: t('productTour.networkMembersWelcome.welcome.description'),
        side: 'bottom',
        nextBtnText: popoverTexts.nextBtnText,
        onNextClick: (_element, _step, { driver }) => {
          actions.persist(STEP.FORM, false, false)
          actions.setTourCursor(STEP.FORM)
          actions.detachDriver(driver)
          actions.openInvitationModal()
        },
      },
    },
  ]
}

export function buildModalDriveSteps(
  t: TFunction,
  actions: {
    persist: TourPersistFn
    detachDriver: DetachDriverFn
    setTourCursor: (index: number) => void
  }
): DriveStep[] {
  return [
    {
      element: tourSel('invitationForm'),
      popover: {
        title: t('productTour.networkMembersWelcome.form.title'),
        description: t('productTour.networkMembersWelcome.form.description'),
        side: 'bottom',
        onNextClick: (_element, _step, { driver }) => {
          actions.persist(STEP.CONTEXT, false, false)
          actions.setTourCursor(STEP.CONTEXT)
          actions.detachDriver(driver)
        },
      },
    },
  ]
}

export function buildShellDriveSteps(
  t: TFunction,
  actions: {
    persist: TourPersistFn
    detachDriver: DetachDriverFn
    setTourCursor: (index: number | null) => void
  }
): DriveStep[] {
  return [
    {
      element: tourSel('contextSwitcher'),
      popover: {
        title: t('productTour.networkMembersWelcome.contextSwitcher.title'),
        description: t(
          'productTour.networkMembersWelcome.contextSwitcher.description'
        ),
        side: 'bottom',
        onNextClick: (_element, _step, { driver }) => {
          actions.persist(STEP.LIST, false, false)
          actions.setTourCursor(STEP.LIST)
          driver.moveNext()
        },
      },
    },
    {
      element: tourSel('membersList'),
      popover: {
        title: t('productTour.networkMembersWelcome.membersList.title'),
        description: t(
          'productTour.networkMembersWelcome.membersList.description'
        ),
        side: 'top',
        onNextClick: (_element, _step, { driver }) => {
          actions.persist(STEP.LIST, true, true)
          actions.setTourCursor(null)
          actions.detachDriver(driver)
        },
      },
    },
  ]
}
