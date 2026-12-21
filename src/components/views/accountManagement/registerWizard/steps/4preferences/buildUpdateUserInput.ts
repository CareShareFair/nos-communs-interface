import { base64ToFile } from '@utils/image'
import { getShortLanguage } from '@utils/language'
import { GlobalState } from 'little-state-machine'

import { RegisterWizardPreferencesFormData } from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'
import { CommunicationMode, UpdateUserInput } from '@/graphql/api/generated'

/** Only the sliver of `AuthUser__UserFragment` this builder actually reads. */
export interface UpdateUserInputAuthUser {
  id: string
  settings?: { id?: string | null } | null
}

/**
 * Builds the `updateUser` input for the authenticated ("update") branch of the
 * final wizard step: an already-signed-in user (e.g. an SSO JIT-provisioned
 * account) completing their profile, instead of a brand new registration.
 *
 * Reuses the same store slices (`personalInformations`/`location`/
 * `preferences`/`avatar`) as the create-mode assembly, but:
 * - targets `id: authUser.id` (and `settings.id`) instead of creating a user;
 * - drops create-only fields (`password`, `email`, `token`, `invitationId`,
 *   `templateIds`) — the email is not editable here, and the SSO network
 *   membership / invitation acceptance / template creation are create-only
 *   side effects that are intentionally NOT replayed in update mode;
 * - sets `completeOnboarding: true` so the backend marks the onboarding as
 *   done (idempotent — see `UpdateUser::__invoke`).
 */
export const buildUpdateUserInput = (
  state: GlobalState,
  data: RegisterWizardPreferencesFormData,
  authUser: UpdateUserInputAuthUser,
  language: string
): UpdateUserInput => {
  const { avatar, ...personalInformations } = state.personalInformations
  const { abbreviatedName, ...preferences } = { ...state.preferences, ...data }
  const { address: streetAddress, ...location } = state.location

  return {
    id: authUser.id,
    ...personalInformations,
    ...location,
    streetAddress,
    settings: {
      id: authUser.settings?.id,
      ...preferences,
      preferedCommunicationMode:
        preferences.preferedCommunicationMode ?? CommunicationMode.Email,
      useAbbreviatedName: abbreviatedName,
      language: state.invitedLanguage ?? getShortLanguage(language),
      currencySymbol: '€',
    },
    avatar: avatar ? base64ToFile(avatar) : undefined,
    completeOnboarding: true,
  }
}
