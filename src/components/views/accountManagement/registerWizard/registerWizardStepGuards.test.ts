import { describe, expect, it } from 'vitest'

import {
  AUTHENTICATED_MIN_STEP,
  clampStepIndex,
  getRegisterWizardMinStep,
} from './registerWizardStepGuards'

describe('getRegisterWizardMinStep', () => {
  it('floors an authenticated user at the PersonalInformations step', () => {
    expect(getRegisterWizardMinStep(true)).toBe(AUTHENTICATED_MIN_STEP)
  })

  it('keeps the Welcome step reachable for anonymous users', () => {
    expect(getRegisterWizardMinStep(false)).toBe(0)
  })
})

describe('clampStepIndex', () => {
  it('raises a too-low step up to the floor', () => {
    expect(clampStepIndex(0, 2, 5)).toBe(2)
    expect(clampStepIndex(1, 2, 5)).toBe(2)
  })

  it('leaves an in-range step untouched', () => {
    expect(clampStepIndex(3, 2, 5)).toBe(3)
    expect(clampStepIndex(0, 0, 5)).toBe(0)
  })

  it('caps a too-high step at the ceiling', () => {
    expect(clampStepIndex(99, 0, 5)).toBe(5)
  })

  it('applies max then min, so an inconsistent ceiling wins over the floor', () => {
    // Defensive edge case that should never happen with real wizard indices
    // (minStep is always <= maxIndex there); documents the actual precedence.
    expect(clampStepIndex(10, 4, 3)).toBe(3)
  })
})
