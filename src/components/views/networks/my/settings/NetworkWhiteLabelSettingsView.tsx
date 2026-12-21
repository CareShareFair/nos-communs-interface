import { useQuery } from '@apollo/client/react'
import { Badge, Box, Flex, HStack, Stack, Text } from '@chakra-ui/react'
import React, { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCode, LuLock, LuMail, LuPalette } from 'react-icons/lu'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { HubPage } from '@/components/templates/Hub/HubPage'
import { Alert } from '@/components/ui/alert'
import { SettingsCard } from '@/components/ui/settings-card'
import { NetworkBrandingSettingsDocument } from '@/graphql/api/generated'
import { useWhiteLabelFeature } from '@/hooks/featureFlags'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

import { DedicatedSpaceDangerZone } from './domains/DedicatedSpaceDangerZone'
import { DedicatedSpaceOpeningPanel } from './domains/DedicatedSpaceOpeningPanel'
import { NetworkAddressSettings } from './domains/NetworkAddressSettings'
import { BrandDraftProvider, COMMUNO_YELLOW } from './whiteLabel/brandDraft'
import { BrandPreviewPanel } from './whiteLabel/BrandPreviewPanel'
import { BRAND_SWATCHES } from './whiteLabel/brandSwatches'
import { NetworkCustomCssSettings } from './whiteLabel/NetworkCustomCssSettings'
import { NetworkEmailBrandingSettings } from './whiteLabel/NetworkEmailBrandingSettings'
import { NetworkSurfaceSettings } from './whiteLabel/NetworkSurfaceSettings'
import { NetworkVisualIdentitySettings } from './whiteLabel/NetworkVisualIdentitySettings'
import { WhiteLabelAnchors } from './whiteLabel/WhiteLabelAnchors'

/**
 * "Marque blanche": everything that makes a network look and sound like itself.
 *
 * One page, not four stacked blocks. Address, colour, logos and wording are a single decision —
 * what the network looks like to someone who receives its mail or opens its address — so they
 * read in one continuous order, with the anchors above saying where you are, and one pinned
 * preview to the right giving the page its spine. The three small per-section previews it
 * replaces each showed a fragment too small to judge.
 *
 * Closing the dedicated space sat between the address and the visual identity, cutting the form
 * in half. An irreversible action is not something to cross in the middle of a form: it lives
 * at the foot now, folded, and asks for the network's name before it does anything.
 *
 * Identity and e-mails stay locked until the dedicated space is open. Not to upsell: a colour
 * and a logo have nowhere to apply on the shared platform, and letting someone spend an
 * afternoon choosing them only to see nothing change is worse than saying so.
 *
 * Behind the `white-label` PostHog flag while this settles; the nav entry is gated by the same
 * hook, and this guard covers the direct URL.
 */
export const NetworkWhiteLabelSettings = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()
  const enabled = useWhiteLabelFeature()

  if (!slug) {
    throw new Error('slug is required')
  }

  const networkIri = generatePath(NetworksRoutes.IRI, { slug })

  const { data, error, loading, refetch } = useQuery(
    NetworkBrandingSettingsDocument,
    { variables: { id: networkIri }, skip: !enabled }
  )

  // A space that is isolated but has no address yet is being born.
  const beingBorn = Boolean(
    data?.network?.isolated && !data.network.dedicatedSpaceUrl
  )

  // Latched, and above every early return because that is where hooks belong. Once the waiting
  // screen has started it keeps the page: releasing it the instant the address appeared tore it
  // down at the exact moment it had something to say — the rows never turned green, the
  // countdown never ran, and the settings screen simply flashed into place. Someone who had
  // waited several minutes saw nothing of the ending.
  const [latched, setLatched] = useState(false)

  useEffect(() => {
    if (beingBorn) {
      setLatched(true)
    }
  }, [beingBorn])

  if (!enabled) {
    return null
  }

  if (error) {
    return t('global:error')
  }

  const network = data?.network

  if (!network) {
    return loading ? <FullScreenLoader /> : t('global:error')
  }

  const opened = network.isolated
  const host = network.dedicatedSpaceUrl?.replace(/^https?:\/\//, '') ?? null

  // Everything below would be configuration for an address that does not answer — and worse,
  // the screen would look finished while the browser two clicks away meets a certificate
  // error. The waiting screen takes the whole page until there is somewhere to go.
  //
  // Derived from state rather than from "did this tab just click activate", which is what the
  // first version got wrong: reload the page, come back tomorrow, or open the screen from
  // another device, and the wait became invisible again.
  if (beingBorn || latched) {
    return (
      <HubPage
        title={t('hub.nav.whiteLabel')}
        description={t('networks.settings.whiteLabel.description')}
      >
        <DedicatedSpaceOpeningPanel slug={slug} networkIri={networkIri} />
      </HubPage>
    )
  }

  return (
    <HubPage
      title={t('hub.nav.whiteLabel')}
      description={t('networks.settings.whiteLabel.description')}
    >
      <BrandDraftProvider
        initial={{
          color: network.primaryColor ?? '',
          textColor: network.primaryTextColor ?? '',
          backgroundLight: network.backgroundColorLight ?? '',
          backgroundDark: network.backgroundColorDark ?? '',
          senderName: network.emailSenderName ?? '',
          replyTo: network.emailReplyTo ?? '',
          welcome: network.emailWelcomeMessage ?? '',
          signature: network.emailSignature ?? '',
          hidePoweredBy: network.hidePoweredBy,
        }}
      >
        {opened ? <WhiteLabelAnchors /> : null}

        <Flex
          gap={5}
          align="flex-start"
          direction={{ base: 'column', xl: 'row' }}
        >
          <Stack flex="1" minW={0} w="full" gap={6}>
            <Box id="address" scrollMarginTop="5.5rem">
              <NetworkAddressSettings />
            </Box>

            {opened ? null : (
              <Alert status="info" title="">
                {t('networks.settings.branding.lockedNotice')}
              </Alert>
            )}

            <Box id="identity" scrollMarginTop="5.5rem">
              <SettingsCard
                icon={LuPalette}
                title={t('networks.settings.branding.identity.title')}
                description={
                  opened
                    ? t('networks.settings.branding.identity.description')
                    : t('networks.settings.branding.identity.lockedDescription')
                }
              >
                {opened ? (
                  <NetworkVisualIdentitySettings
                    networkIri={networkIri}
                    slug={slug}
                    branding={network}
                    onSaved={() => void refetch()}
                  >
                    <NetworkSurfaceSettings
                      networkIri={networkIri}
                      slug={slug}
                      stored={{
                        light: network.backgroundColorLight ?? null,
                        dark: network.backgroundColorDark ?? null,
                      }}
                      onSaved={() => void refetch()}
                    />
                  </NetworkVisualIdentitySettings>
                ) : (
                  <LockedIdentityPreview />
                )}
              </SettingsCard>
            </Box>

            <Box id="email" scrollMarginTop="5.5rem">
              <SettingsCard
                icon={LuMail}
                title={t('networks.settings.branding.email.title')}
                description={
                  opened
                    ? t('networks.settings.branding.email.description')
                    : t('networks.settings.branding.email.lockedDescription')
                }
              >
                {opened ? (
                  <NetworkEmailBrandingSettings
                    networkIri={networkIri}
                    branding={network}
                    canHidePoweredBy={network.hasIsolatedSpaceFeature}
                    onSaved={() => void refetch()}
                  />
                ) : (
                  <LockedBadge />
                )}
              </SettingsCard>
            </Box>

            <Box id="css" scrollMarginTop="5.5rem">
              <SettingsCard
                icon={LuCode}
                title={t('networks.settings.branding.css.title')}
                description={t('networks.settings.branding.css.description')}
              >
                {opened ? (
                  <NetworkCustomCssSettings
                    networkIri={networkIri}
                    initialCss={network.customCss ?? ''}
                    onSaved={() => void refetch()}
                  />
                ) : (
                  <LockedBadge />
                )}
              </SettingsCard>
            </Box>

            {opened ? (
              <Box pt={2} borderTopWidth="1px">
                <Text
                  mt={4}
                  mb={2.5}
                  textStyle="xs"
                  fontWeight="bold"
                  color="fg.subtle"
                  textTransform="uppercase"
                  letterSpacing="0.06em"
                >
                  {t('networks.settings.domains.deactivation.zone')}
                </Text>
                <DedicatedSpaceDangerZone networkIri={networkIri} slug={slug} />
              </Box>
            ) : null}
          </Stack>

          {opened ? (
            <BrandPreviewPanel
              branding={network}
              networkIri={networkIri}
              host={host}
              canHidePoweredBy={network.hasIsolatedSpaceFeature}
            />
          ) : null}
        </Flex>
      </BrandDraftProvider>
    </HubPage>
  )
}

/**
 * The design's locked state: the shape of what is coming, greyed out.
 *
 * Deliberately inert rather than a disabled form — a form that looks editable and refuses
 * every keystroke is more frustrating than a picture of one.
 */
const LockedIdentityPreview = () => (
  <Stack gap={4}>
    <LockedBadge />
    <Flex gap={3} align="center" opacity={0.45} wrap="wrap">
      <Flex gap={2}>
        {BRAND_SWATCHES.slice(0, 5).map((swatch) => (
          <Box key={swatch} w="30px" h="30px" rounded="md" bg={swatch} />
        ))}
      </Flex>
      <Box h="30px" w="1px" bg="border" />
      <Flex gap={2}>
        {[112, 44, 112].map((width, index) => (
          <Box
            key={index}
            w={`${width}px`}
            h="34px"
            rounded="md"
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="border.emphasized"
          />
        ))}
      </Flex>
    </Flex>
  </Stack>
)

const LockedBadge = () => {
  const { t } = useTranslation()

  return (
    <HStack>
      <Badge variant="subtle" gap={1.5}>
        <LuLock size={12} />
        {t('networks.settings.branding.locked')}
      </Badge>
    </HStack>
  )
}

export const NetworkWhiteLabelSettingsPage = NetworkWhiteLabelSettings
