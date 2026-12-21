import { useMutation } from '@apollo/client/react'
import { Box, Flex, Text, Theme } from '@chakra-ui/react'
import React, { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuGlobe,
  LuImage,
  LuLayoutGrid,
  LuMail,
  LuMoon,
  LuSend,
  LuSun,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { toaster } from '@/components/ui/toaster'
import { SendBrandingTestEmailDocument } from '@/graphql/api/generated'
import { deriveBrandText, deriveOnBrand } from '@/theme/brandRamp'
import { DEFAULT_CANVAS, neutralRampVariables } from '@/theme/neutralRamp'

import { COMMUNO_YELLOW, useBrandDraft } from './brandDraft'

export interface PreviewBranding {
  name: string
  logo?: { contentUrl?: string | null } | null
  squareIcon?: { contentUrl?: string | null } | null
  emailLogo?: { contentUrl?: string | null } | null
  cover?: { contentUrl?: string | null } | null
}

type Mode = 'app' | 'mail' | 'public'

/**
 * One preview for the whole screen, pinned to the scroll.
 *
 * Address, colour, logos and wording are a single decision — what the network looks like to
 * someone who receives its mail or opens its address. Splitting the preview per section, as
 * this screen did, made that decision look like three unrelated ones and left each picture too
 * small to read. Here it is one panel, three faces, and it stays put while the form scrolls
 * past it.
 *
 * The faces are pictures, not the real thing: enough to judge a colour and a logo, never a
 * promise about the rendering. The one thing they do render truthfully is the values being
 * typed, straight from the draft.
 */
export const BrandPreviewPanel = ({
  branding,
  networkIri,
  host,
  canHidePoweredBy,
}: {
  branding: PreviewBranding
  networkIri: string
  /** The primary serving host, shown in the footers, or null while the space has no address. */
  host: string | null
  canHidePoweredBy: boolean
}) => {
  const { t } = useTranslation()
  const [mode, setMode] = useState<Mode>('app')
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const draft = useBrandDraft()
  const color = draft.color.trim() || COMMUNO_YELLOW

  /**
   * The page colours, written as custom properties on the faces themselves.
   *
   * Inline rather than through {@link applyNeutralRamp}, which repaints the document: an
   * administrator configuring a network from the shared platform must see their colours here
   * without Communo's own pages changing around them. Inline custom properties beat the page's
   * rules, so the faces show the truth either way — and they show the platform's defaults while
   * the draft is empty, which is also the truth.
   */
  const surfaces =
    neutralRampVariables(
      (theme === 'light'
        ? draft.backgroundLight
        : draft.backgroundDark
      ).trim() || DEFAULT_CANVAS[theme],
      theme
    ) ?? undefined

  // A picture of an e-mail is still a picture. This sends the real thing, through the real
  // path, to the administrator's own address — the server takes no recipient.
  const [sendTest, { loading: sending }] = useMutation(
    SendBrandingTestEmailDocument,
    {
      onCompleted: () =>
        toaster.create({
          type: 'success',
          title: t('networks.settings.branding.previewPanel.testSent'),
        }),
      onError: (error) =>
        toaster.create({ type: 'error', title: error.message }),
    }
  )

  const modes: [Mode, string, typeof LuLayoutGrid][] = [
    ['app', t('networks.settings.branding.previewPanel.app'), LuLayoutGrid],
    ['mail', t('networks.settings.branding.previewPanel.mail'), LuMail],
    ['public', t('networks.settings.branding.previewPanel.public'), LuGlobe],
  ]

  return (
    <Box
      w={{ base: 'full', xl: '360px' }}
      flexShrink={0}
      position={{ base: 'static', xl: 'sticky' }}
      top={{ xl: '9.5rem' }}
      alignSelf="flex-start"
    >
      <Box borderWidth="1px" rounded="2xl" p={4} bg="bg.panel">
        <Flex align="center" gap={2} mb={3}>
          <Text
            textStyle="xs"
            fontWeight="bold"
            color="fg.subtle"
            textTransform="uppercase"
            letterSpacing="0.06em"
          >
            {t('networks.settings.branding.previewPanel.title')}
          </Text>
          {/* Light and dark, because a network picks its colour once and its members read in
              both — and a mark drawn for a white header disappears on a dark one, which is
              exactly the thing nobody notices until a member reports it. The e-mail face is
              excluded: an e-mail does not follow the reader's app theme. */}
          {mode === 'mail' ? null : (
            <Flex ml="auto" gap={1} p={0.5} bg="bg.subtle" rounded="full">
              {(
                [
                  ['light', LuSun],
                  ['dark', LuMoon],
                ] as const
              ).map(([value, Icon]) => (
                <Button
                  key={value}
                  type="button"
                  variant="plain"
                  size="xs"
                  minW="1.7rem"
                  h="1.5rem"
                  px={0}
                  rounded="full"
                  aria-label={t(
                    `networks.settings.branding.previewPanel.theme.${value}`
                  )}
                  aria-pressed={theme === value}
                  bg={theme === value ? 'bg.panel' : 'transparent'}
                  color={theme === value ? 'fg' : 'fg.subtle'}
                  onClick={() => setTheme(value)}
                >
                  <Icon size={12} />
                </Button>
              ))}
            </Flex>
          )}
        </Flex>

        <Flex gap={1} p={1} mb={3} bg="bg.subtle" rounded="full">
          {modes.map(([key, label, Icon]) => {
            const active = key === mode

            return (
              <Button
                key={key}
                type="button"
                variant="plain"
                size="xs"
                flex="1"
                gap={1}
                px={1}
                minW={0}
                minH="1.9rem"
                fontSize="11px"
                rounded="full"
                aria-pressed={active}
                bg={active ? 'bg.panel' : 'transparent'}
                borderWidth="1px"
                borderColor={active ? 'border' : 'transparent'}
                color={active ? 'fg' : 'fg.subtle'}
                fontWeight={active ? 'bold' : 'medium'}
                onClick={() => setMode(key)}
              >
                <Icon size={11} style={{ flexShrink: 0 }} />
                {label}
              </Button>
            )
          })}
        </Flex>

        {mode === 'app' ? (
          // `Theme` scopes the colour mode to this subtree, so a dark preview renders inside a
          // light screen without any of the faces knowing which theme they are in. Painting
          // them with explicit palettes instead would have meant two sets of colours to keep in
          // step with the application's own — the exact drift a preview exists to catch.
          <Theme appearance={theme} style={surfaces}>
            <AppFace
              branding={branding}
              color={color}
              host={host}
              appearance={theme}
            />
          </Theme>
        ) : mode === 'mail' ? (
          <MailFace
            branding={branding}
            color={color}
            host={host}
            canHidePoweredBy={canHidePoweredBy}
          />
        ) : (
          <Theme appearance={theme} style={surfaces}>
            <PublicFace
              branding={branding}
              color={color}
              host={host}
              canHidePoweredBy={canHidePoweredBy}
            />
          </Theme>
        )}

        <Flex mt={3}>
          {mode === 'mail' ? (
            <Button
              size="xs"
              variant="outline"
              rounded="full"
              gap={1.5}
              loading={sending}
              onClick={() =>
                void sendTest({ variables: { input: { id: networkIri } } })
              }
            >
              <LuSend size={12} />
              {t('networks.settings.branding.previewPanel.sendTest')}
            </Button>
          ) : null}
        </Flex>
      </Box>
    </Box>
  )
}

/** The chrome a member sees inside the app, painted in the chosen colour. */
const AppFace = ({
  branding,
  color,
  host,
  appearance,
}: {
  branding: PreviewBranding
  color: string
  host: string | null
  appearance: 'light' | 'dark'
}) => {
  // The label colour the application will actually use on this background: the tone the network
  // chose, or the best-scoring one until it chooses. It was `white` here, which on Communo's own
  // yellow is 1.3:1 — text technically present and practically absent, in the panel whose whole
  // job is to show an administrator what they are choosing.
  //
  // Resolved per face rather than passed down: `deriveOnBrand` answers from its cache after the
  // first call, so three calls cost one, and each face stays readable on its own.
  const { t } = useTranslation()
  const draft = useBrandDraft()
  const onColor = draft.textColor.trim() || deriveOnBrand(color) || 'white'
  const inkColor = deriveBrandText(color, appearance) ?? 'fg'

  return (
    // The page around the chrome, not just the chrome: the whole point of the two colours below
    // is what the reader sees behind everything, and a face drawn only in panels would have shown
    // an administrator every surface except the one they were choosing.
    <Box borderWidth="1px" rounded="xl" overflow="hidden" bg="bg.canvas">
      <Flex
        align="center"
        gap={2}
        px={3}
        py={2}
        bg="bg.header"
        borderBottomWidth="1px"
      >
        <Flex gap={1}>
          {[0, 1, 2].map((dot) => (
            <Box
              key={dot}
              w="7px"
              h="7px"
              rounded="full"
              bg="border.emphasized"
            />
          ))}
        </Flex>
        <Flex
          ml={1.5}
          flex="1"
          minW={0}
          align="center"
          px={2.5}
          py={1}
          rounded="full"
          bg="bg.subtle"
          borderWidth="1px"
        >
          <Text fontFamily="mono" textStyle="xs" color="fg.muted" truncate>
            {host ?? t('networks.settings.branding.previewPanel.noHost')}
          </Text>
        </Flex>
      </Flex>

      <Flex
        align="center"
        gap={2}
        px={3}
        py={2.5}
        bg="bg.header"
        borderBottomWidth="1px"
      >
        {branding.logo?.contentUrl ? (
          <img
            src={branding.logo.contentUrl}
            alt={branding.name}
            style={{ maxHeight: 20, maxWidth: 110, objectFit: 'contain' }}
          />
        ) : (
          <>
            <Box w="20px" h="20px" rounded="md" bg={color} />
            <Text textStyle="xs" fontWeight="bold" truncate>
              {branding.name}
            </Text>
          </>
        )}
        <Box ml="auto" w="22px" h="22px" rounded="full" bg={color} />
      </Flex>

      <Box p={3}>
        <Flex gap={1} mb={3}>
          {['materials', 'bookings'].map((key, index) => (
            <Box
              key={key}
              px={2.5}
              py={1}
              rounded="full"
              bg={index === 0 ? color : 'transparent'}
            >
              <Text
                textStyle="xs"
                fontWeight="bold"
                color={index === 0 ? onColor : 'fg.muted'}
              >
                {t(`networks.settings.branding.identity.previewTab.${key}`)}
              </Text>
            </Box>
          ))}
        </Flex>
        {/* A card, so the face shows the page *and* what sits on it — the two surfaces the
            colour below derives, and the pair whose separation is the thing worth checking. */}
        <Box bg="bg.panel" borderWidth="1px" rounded="lg" p={2.5} mb={3}>
          <Box h="7px" w="72%" rounded="sm" bg="border" mb={2} />
          <Box h="7px" w="52%" rounded="sm" bg="border" />
        </Box>
        <Flex gap={2}>
          <Box px={3} py={1.5} rounded="full" bg={color}>
            <Text textStyle="xs" fontWeight="bold" color={onColor}>
              {t('networks.settings.branding.identity.previewPrimary')}
            </Text>
          </Box>
          {/*
            An outline button is the brand colour used as *ink*, and the chosen colour cannot be
            that: it was picked to be a surface. Communo's own yellow on this white panel is
            1.3:1 — a border and a label that are drawn and cannot be seen, which is precisely
            what an administrator was being shown as a faithful preview.

            `deriveBrandText` is what the theme's own `brand.fg` resolves to, so the preview and
            the application agree rather than each having an opinion.
          */}
          <Box
            px={3}
            py={1.5}
            rounded="full"
            borderWidth="1.5px"
            borderColor={inkColor}
          >
            <Text textStyle="xs" fontWeight="bold" color={inkColor}>
              {t('networks.settings.branding.identity.previewSecondary')}
            </Text>
          </Box>
        </Flex>
      </Box>
    </Box>
  )
}

/**
 * A notification as a member receives it.
 *
 * Fixed light colours, not theme tokens: this is a picture of an e-mail, and an e-mail does not
 * follow the reader's app theme. Showing it dark here would preview something nobody receives.
 */
const MailFace = ({
  branding,
  color,
  host,
  canHidePoweredBy,
}: {
  branding: PreviewBranding
  color: string
  host: string | null
  canHidePoweredBy: boolean
}) => {
  // The label colour the application will actually use on this background: the tone the network
  // chose, or the best-scoring one until it chooses. It was `white` here, which on Communo's own
  // yellow is 1.3:1 — text technically present and practically absent, in the panel whose whole
  // job is to show an administrator what they are choosing.
  //
  // Resolved per face rather than passed down: `deriveOnBrand` answers from its cache after the
  // first call, so three calls cost one, and each face stays readable on its own.
  const { t } = useTranslation()
  const draft = useBrandDraft()
  const onColor = draft.textColor.trim() || deriveOnBrand(color) || 'white'
  const displayName = draft.senderName.trim() || branding.name

  return (
    <Box rounded="xl" overflow="hidden" borderWidth="1px" bg="#FFFFFF">
      <Flex align="center" justify="center" py={4} bg={color} minH="56px">
        {branding.emailLogo?.contentUrl ? (
          <img
            src={branding.emailLogo.contentUrl}
            alt={displayName}
            style={{ maxHeight: 28, maxWidth: '70%', objectFit: 'contain' }}
          />
        ) : (
          <Text
            fontWeight="extrabold"
            fontSize="19px"
            color={onColor}
            letterSpacing="-0.02em"
          >
            {displayName}
          </Text>
        )}
      </Flex>
      <Box p={4}>
        <Text
          fontSize="10px"
          color="#8A94A2"
          textTransform="uppercase"
          letterSpacing="0.08em"
          fontWeight="bold"
        >
          {t('networks.settings.branding.previewPanel.from', {
            name: displayName,
          })}
        </Text>
        <Text fontWeight="bold" fontSize="15px" color="#1F2933" mt={2}>
          {t('networks.settings.branding.email.previewSubject', {
            name: branding.name,
          })}
        </Text>
        <Text fontSize="11.5px" color="#5B6672" lineHeight="1.6" mt={2}>
          {draft.welcome.trim() ||
            t('networks.settings.branding.email.previewBodyFallback')}
        </Text>
        <Flex mt={3}>
          <Box px={4} py={2} rounded="full" bg={color}>
            <Text fontSize="11.5px" fontWeight="bold" color={onColor}>
              {t('networks.settings.branding.email.previewCta')}
            </Text>
          </Box>
        </Flex>
        <Box mt={3.5} pt={3} borderTopWidth="1px" borderColor="#E7EBF1">
          {draft.signature.trim() ? (
            <Text
              fontSize="11px"
              color="#5B6672"
              lineHeight="1.6"
              whiteSpace="pre-line"
            >
              {draft.signature.trim()}
            </Text>
          ) : null}
          {host ? (
            <Text fontFamily="mono" fontSize="11px" color="#6B7280" mt={1.5}>
              {host}
            </Text>
          ) : null}
          {!draft.hidePoweredBy || !canHidePoweredBy ? (
            <Text fontSize="10.5px" color="#98A2B3" mt={1.5}>
              {t('networks.settings.branding.email.poweredBy')}
            </Text>
          ) : null}
        </Box>
      </Box>
    </Box>
  )
}

/** The network's public page — the one place the cover and the square icon are seen. */
const PublicFace = ({
  branding,
  color,
  host,
  canHidePoweredBy,
}: {
  branding: PreviewBranding
  color: string
  host: string | null
  canHidePoweredBy: boolean
}) => {
  // The label colour the application will actually use on this background: the tone the network
  // chose, or the best-scoring one until it chooses. It was `white` here, which on Communo's own
  // yellow is 1.3:1 — text technically present and practically absent, in the panel whose whole
  // job is to show an administrator what they are choosing.
  //
  // Resolved per face rather than passed down: `deriveOnBrand` answers from its cache after the
  // first call, so three calls cost one, and each face stays readable on its own.
  const { t } = useTranslation()
  const draft = useBrandDraft()
  const onColor = draft.textColor.trim() || deriveOnBrand(color) || 'white'

  return (
    <Box rounded="xl" overflow="hidden" borderWidth="1px" bg="bg.panel">
      <Flex
        h="104px"
        align="center"
        justify="center"
        bg="bg.subtle"
        borderBottomWidth="1px"
        overflow="hidden"
      >
        {branding.cover?.contentUrl ? (
          <img
            src={branding.cover.contentUrl}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <Flex direction="column" align="center" gap={1.5} color="fg.subtle">
            <LuImage size={20} />
            <Text textStyle="xs">
              {t('networks.settings.branding.identity.slot.cover.title')}
            </Text>
          </Flex>
        )}
      </Flex>
      <Box p={3.5}>
        <Flex align="center" mt="-30px" mb={3}>
          <Flex
            w="42px"
            h="42px"
            rounded="xl"
            bg={color}
            align="center"
            justify="center"
            borderWidth="2px"
            borderColor="bg.panel"
            overflow="hidden"
            flexShrink={0}
          >
            {branding.squareIcon?.contentUrl ? (
              <img
                src={branding.squareIcon.contentUrl}
                alt=""
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <Text fontWeight="extrabold" fontSize="13px" color={onColor}>
                {branding.name.slice(0, 2).toUpperCase()}
              </Text>
            )}
          </Flex>
        </Flex>
        <Text fontWeight="extrabold" fontSize="15px">
          {branding.name}
        </Text>
        <Flex mt={3}>
          <Box px={3} py={1.5} rounded="full" bg={color}>
            <Text textStyle="xs" fontWeight="bold" color={onColor}>
              {t('networks.settings.branding.previewPanel.joinCta')}
            </Text>
          </Box>
        </Flex>
        <Flex mt={3} pt={2.5} borderTopWidth="1px" gap={2} align="center">
          {host ? (
            <Text fontFamily="mono" textStyle="xs" color="fg.subtle" truncate>
              {host}
            </Text>
          ) : null}
          {!draft.hidePoweredBy || !canHidePoweredBy ? (
            <Text ml="auto" textStyle="xs" color="fg.subtle" flexShrink={0}>
              {t('networks.settings.branding.email.poweredBy')}
            </Text>
          ) : null}
        </Flex>
      </Box>
    </Box>
  )
}
