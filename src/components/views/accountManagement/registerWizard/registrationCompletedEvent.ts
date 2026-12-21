import type { GlobalState } from 'little-state-machine'

/**
 * Conversion event of the classic registration wizard, sent from the browser once the account
 * exists and the person is signed in, so that PostHog ties it to the session (and the landing
 * page) the sign-up started from. The guided path has its own event,
 * `registration_express_completed`.
 */
export const REGISTRATION_COMPLETED_EVENT = 'registration_completed'

export type RegistrationCompletedMethod = 'password' | `sso_${string}`

type InvitationState = Pick<
  GlobalState,
  'invitedNetworkSlug' | 'invitedCircleSlug'
>

/**
 * Only the shape of the sign-up: never the slugs, names or anything the person typed.
 */
export const buildRegistrationCompletedProperties = (
  method: RegistrationCompletedMethod,
  state: InvitationState
) => ({
  method,
  step: 'preferences',
  invitation: state.invitedNetworkSlug
    ? 'network'
    : state.invitedCircleSlug
      ? 'community'
      : 'none',
})
