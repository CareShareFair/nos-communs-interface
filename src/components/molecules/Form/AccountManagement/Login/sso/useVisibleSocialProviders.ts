import { useMemo } from 'react'

import { useMicrosoftSsoFeature } from '@/hooks/featureFlags'

import type { SocialProvider } from './socialProvidersUtils'
import { configuredSocialProviders } from './socialProvidersUtils'

/**
 * Social providers this visitor may actually see, after the feature flags.
 *
 * Shared by the login screen and the register wizard so both take the exact same decision: a
 * provider hidden on one screen and offered on the other would be a trap (sign up with
 * Microsoft, then find no way back in).
 *
 * Microsoft 365 is filtered out entirely when `sso-microsoft` is off — never shown as "coming
 * soon", which is what the env alias is for.
 */
export function useVisibleSocialProviders(): SocialProvider[] {
  const microsoftEnabled = useMicrosoftSsoFeature()

  return useMemo(
    () =>
      configuredSocialProviders().filter(
        (provider) => provider.id !== 'microsoft' || microsoftEnabled
      ),
    [microsoftEnabled]
  )
}
