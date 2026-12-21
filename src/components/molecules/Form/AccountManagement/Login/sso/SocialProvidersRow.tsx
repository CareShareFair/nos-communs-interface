import { HStack, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { BsGoogle, BsMicrosoft } from 'react-icons/bs'

import { SocialProviderPill } from './SocialProviderPill'
import type { SocialProviderId } from './socialProvidersUtils'
import { useVisibleSocialProviders } from './useVisibleSocialProviders'

const ICONS: Record<SocialProviderId, React.ReactNode> = {
  google: <BsGoogle aria-hidden focusable="false" />,
  microsoft: <BsMicrosoft aria-hidden focusable="false" />,
}

interface SocialProvidersRowProps {
  /** Called with the Keycloak alias to broker through. Only fires for wired providers. */
  onSelect: (alias: string) => void
  loading?: boolean
  /** Alias of the SSO method that succeeded last time on this browser, if any. */
  lastUsedAlias?: string | null
}

/**
 * Single centred row of icon-only sign-in providers, shown under "or continue with" on the login
 * screen and above the divider on the register wizard. FranceConnect is not part of it — see
 * socialProvidersUtils.
 *
 * Icons only, so a new provider costs no vertical space and the credentials form stays the centre
 * of the card. Each button carries its brand in a tooltip AND in its accessible name — see
 * SocialProviderPill, where that trade-off is what makes an unlabelled button acceptable.
 * Visibility comes from useVisibleSocialProviders.
 *
 * DOM order matches visual order, so keyboard navigation follows the layout.
 */
export const SocialProvidersRow = ({
  onSelect,
  loading,
  lastUsedAlias,
}: SocialProvidersRowProps) => {
  const { t } = useTranslation()
  const providers = useVisibleSocialProviders()

  if (providers.length === 0) {
    return null
  }

  // Nos Communs patch (15 December 2026): wired providers are full-width buttons, stacked, with
  // one line on what the provider learns and what happens to an existing password account.
  const wired = providers.filter((provider) => provider.alias !== null)
  if (wired.length > 0) {
    return (
      <Stack gap={2} width="full">
        {wired.map((provider) => (
          <SocialProviderPill
            key={provider.id}
            label={provider.label}
            icon={ICONS[provider.id]}
            loading={loading}
            lastUsed={provider.alias === lastUsedAlias}
            onClick={() => {
              onSelect(provider.alias as string)
            }}
          />
        ))}
        <Text fontSize="sm" color="fg.muted" textAlign="center">
          {t('nosCommuns.connexionExterne.note')}
        </Text>
      </Stack>
    )
  }

  return (
    <HStack gap={3} justify="center">
      {providers.map((provider) => (
        <SocialProviderPill
          key={provider.id}
          label={provider.label}
          icon={ICONS[provider.id]}
          loading={loading}
          lastUsed={provider.alias !== null && provider.alias === lastUsedAlias}
          onClick={
            provider.alias
              ? () => {
                  onSelect(provider.alias as string)
                }
              : undefined
          }
        />
      ))}
    </HStack>
  )
}
