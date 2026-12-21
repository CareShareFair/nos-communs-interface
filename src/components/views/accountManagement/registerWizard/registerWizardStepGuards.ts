/**
 * Pure helpers for the register wizard's step-floor logic. Extracted from
 * `RegisterWizardHomeView.tsx` so the clamp math is unit-testable without
 * mounting the view (auth context, Apollo, nuqs, little-state-machine).
 */

// Index of `PersonalInformationsStep` in `stepsComponents`
// (RegisterWizardHomeView.tsx) — the first step an already-authenticated user
// may reach. Welcome(0) and Credentials(1) are skipped for them: the account
// already exists and email/password aren't editable from this wizard.
export const AUTHENTICATED_MIN_STEP = 2

/**
 * The step floor an authenticated user must never go below. Anonymous users
 * keep the original floor (0: Welcome).
 */
export const getRegisterWizardMinStep = (isAuthenticated: boolean): number =>
  isAuthenticated ? AUTHENTICATED_MIN_STEP : 0

/**
 * Clamps a step index between a floor (`minStep`) and a ceiling (`maxIndex`).
 * Used both to normalize the `?step=` query param and, defensively, to pick
 * which step component actually renders.
 */
export const clampStepIndex = (
  step: number,
  minStep: number,
  maxIndex: number
): number => Math.min(Math.max(step, minStep), maxIndex)
