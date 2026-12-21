import 'driver.js/dist/driver.css'

import { type Config, driver, type DriveStep } from 'driver.js'

import { prefersReducedMotion } from '@/utils/prefersReducedMotion'

export type DriverPopoverTexts = {
  nextBtnText: string
  prevBtnText: string
  doneBtnText: string
}

export function createProductTourDriver(
  popoverTexts: DriverPopoverTexts,
  overrides?: Partial<Config>
) {
  return driver({
    showProgress: true,
    // Disable the highlight/spotlight transitions for users who prefer reduced
    // motion (WCAG 2.3.3); the tour still works, just without animation.
    animate: !prefersReducedMotion(),
    popoverClass: 'communoProductTourPopover',
    nextBtnText: popoverTexts.nextBtnText,
    prevBtnText: popoverTexts.prevBtnText,
    doneBtnText: popoverTexts.doneBtnText,
    ...overrides,
  })
}

export type { Config, DriveStep }
