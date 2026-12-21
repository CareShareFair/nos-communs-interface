/** Persisted step indices for `NETWORK_MEMBERS_WELCOME_TOUR_ID` (must stay stable). */
export const NETWORK_MEMBERS_WELCOME_STEP_INDEX = {
  WELCOME: 0,
  FORM: 1,
  /** Deprecated: previous "share link" step kept for backward-compatible persisted progress. */
  SHARE: 2,
  CONTEXT: 3,
  LIST: 4,
} as const
