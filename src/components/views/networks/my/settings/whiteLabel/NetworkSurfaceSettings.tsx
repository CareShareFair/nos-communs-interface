import { useMutation } from '@apollo/client/react'
import { Box, Button, Flex, HStack, Input, Stack, Text } from '@chakra-ui/react'
import React, { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuMoon, LuSun, LuTriangleAlert } from 'react-icons/lu'

import { isCompleteHex } from '@/components/molecules/ColorPicker/colorHex'
import { ColorPickerPopover } from '@/components/molecules/ColorPicker/ColorPickerPopover'
import { toaster } from '@/components/ui/toaster'
import { useBranding } from '@/contexts/BrandingContext'
import { UpdateNetworkBrandingDocument } from '@/graphql/api/generated'
import { paintsCurrentPage } from '@/theme/applyBrandRamp'
import { applyNeutralRamp } from '@/theme/applyNeutralRamp'
import {
  type Appearance,
  assessCanvas,
  type CanvasVerdict,
  DEFAULT_CANVAS,
} from '@/theme/neutralRamp'

import { useBrandDraft } from './brandDraft'
import { isDefaultCanvas, SURFACE_SWATCHES } from './surfaceSwatches'

/** The two verdicts that describe a colour belonging to the other colour mode. */
const REFUSED: readonly CanvasVerdict[] = ['too-dark', 'too-light']

/** Translation keys follow the project's camel case rather than the verdicts' own spelling. */
const VERDICT_KEY: Record<CanvasVerdict, string> = {
  ok: 'ok',
  'too-dark': 'tooDark',
  'too-light': 'tooLight',
  'low-separation': 'lowSeparation',
  'border-only': 'borderOnly',
}

/**
 * "Fond de page": the colour behind everything, one per colour mode.
 *
 * The brand colour above it paints the accents. This paints the rest — the page, its cards, its
 * header and the greys of every label on it, all derived from one hex per mode at fixed
 * lightness (`theme/neutralRamp.ts`). Two fields rather than a palette for the same reason
 * the brand colour is one field: nine surfaces offered separately are nine chances to make text
 * unreadable, and the derivation cannot be talked into an unreadable pairing.
 *
 * The two modes are shown side by side rather than behind the preview's own light/dark switch: a
 * network picks both once, and seeing them together is what stops the dark one being forgotten
 * until a member mentions it.
 */
export const NetworkSurfaceSettings = ({
  networkIri,
  slug,
  stored,
  onSaved,
}: {
  networkIri: string
  /** The network being configured, to tell "my own space" from "someone's space, from outside". */
  slug: string
  /** What the API holds, to put back when this screen goes away. */
  stored: { light: string | null; dark: string | null }
  onSaved: () => void
}) => {
  const { t } = useTranslation()
  const draft = useBrandDraft()
  const space = useBranding()

  const [update, { loading }] = useMutation(UpdateNetworkBrandingDocument, {
    onCompleted: () => onSaved(),
    onError: (error) => toaster.create({ type: 'error', title: error.message }),
  })

  const paints = paintsCurrentPage(space, slug)

  /**
   * Repaint as the colour is chosen — where the colour belongs, and only once it is a colour.
   *
   * Three conditions, each of which cost something when it was missing. The page has to be the one
   * being configured, or an administrator working from communo.app repaints Communo in a
   * customer's hue. The value has to be a complete hex, or every keystroke on the way to `#0F1115`
   * strips the override and flashes the page back to cream. And it has to be a value the screen
   * would accept: typing a slate into the light field used to paint the whole application
   * black-on-black *and* leave it that way, since nothing is saved and nothing is undone.
   */
  const apply = (light: string, dark: string) => {
    if (!paints) return

    const usable = (value: string, appearance: Appearance): string | null => {
      const trimmed = value.trim()

      if (trimmed === '') return null
      if (!isCompleteHex(trimmed)) return null

      const verdict = assessCanvas(trimmed, appearance)?.verdict ?? 'ok'

      return REFUSED.includes(verdict) ? null : trimmed
    }

    applyNeutralRamp(usable(light, 'light'), usable(dark, 'dark'))
  }

  const set = (appearance: Appearance, value: string) => {
    const next = {
      light: appearance === 'light' ? value : draft.backgroundLight,
      dark: appearance === 'dark' ? value : draft.backgroundDark,
    }

    draft.patch({ backgroundLight: next.light, backgroundDark: next.dark })
    apply(next.light, next.dark)
  }

  /**
   * Put the stored colours back when the screen goes away.
   *
   * The repaint writes a stylesheet into the document head, and this is a single-page application:
   * without this, navigating away from the branding screen leaves the page wearing a colour nobody
   * saved, until a full reload. `stored` rather than "remove the stylesheet", because the server
   * put the saved pair in the head of the *first* HTML and removing our override is only the same
   * thing when nothing was ever saved.
   */
  const restore = useRef(stored)
  restore.current = stored

  useEffect(
    () => () => {
      if (paints) {
        applyNeutralRamp(restore.current.light, restore.current.dark)
      }
    },
    [paints]
  )

  const save = (appearance: Appearance, value: string | null) =>
    void update({
      variables: {
        input: {
          id: networkIri,
          [appearance === 'light'
            ? 'backgroundColorLight'
            : 'backgroundColorDark']: value,
        },
      },
    })

  return (
    <Stack gap={4}>
      <Box>
        <Text fontWeight="semibold" textStyle="sm" mb={1}>
          {t('networks.settings.branding.surfaces.title')}
        </Text>
        <Text textStyle="xs" color="fg.muted">
          {t('networks.settings.branding.surfaces.description')}
        </Text>
      </Box>

      <Flex gap={5} direction={{ base: 'column', md: 'row' }}>
        {(['light', 'dark'] as const).map((appearance) => (
          <CanvasRow
            key={appearance}
            appearance={appearance}
            value={
              appearance === 'light'
                ? draft.backgroundLight
                : draft.backgroundDark
            }
            busy={loading}
            onPick={(value) => {
              set(appearance, value)
              save(appearance, value === '' ? null : value)
            }}
            onType={(value) => set(appearance, value)}
          />
        ))}
      </Flex>
    </Stack>
  )
}

/**
 * One colour mode: its presets, its hex field, and whatever the screen has to say about the
 * colour currently in it.
 */
const CanvasRow = ({
  appearance,
  value,
  busy,
  onPick,
  onType,
}: {
  appearance: Appearance
  /** What is in the draft: an empty string means the platform's own colour. */
  value: string
  busy: boolean
  /** A colour worth storing, or '' to go back to the platform's. */
  onPick: (value: string) => void
  onType: (value: string) => void
}) => {
  const { t } = useTranslation()

  const effective = value.trim() || DEFAULT_CANVAS[appearance]
  const assessment = assessCanvas(effective, appearance)
  const verdict = assessment?.verdict ?? 'ok'
  const refused = REFUSED.includes(verdict)
  const selected = effective.toUpperCase()

  return (
    <Box flex="1" minW={0}>
      <HStack gap={1.5} mb={2} color="fg.muted">
        {appearance === 'light' ? <LuSun size={13} /> : <LuMoon size={13} />}
        <Text textStyle="xs" fontWeight="bold">
          {t(`networks.settings.branding.surfaces.${appearance}`)}
        </Text>
      </HStack>

      <Flex gap={2} wrap="wrap" mb={2.5}>
        {SURFACE_SWATCHES[appearance].map((swatch) => {
          const active = swatch.hex.toUpperCase() === selected

          return (
            // A real button for the same reason as the brand swatches: these are choices that
            // have to be reachable with a keyboard and announced, and `aria-pressed` means
            // nothing on a div.
            <Button
              key={swatch.hex}
              type="button"
              variant="plain"
              aria-label={t(
                `networks.settings.branding.surfaces.preset.${swatch.key}`
              )}
              aria-pressed={active}
              disabled={busy}
              w="38px"
              h="38px"
              minW="38px"
              p={0}
              rounded="lg"
              bg={swatch.hex}
              flexShrink={0}
              borderWidth="2px"
              borderColor={active ? 'fg' : 'border.emphasized'}
              _hover={{ bg: swatch.hex }}
              // The platform's own colour means "nothing stored" rather than "this hex stored".
              // A network that later changes its mind about the whole feature then gets whatever
              // Communo wears next, not a frozen copy of today.
              onClick={() =>
                onPick(
                  isDefaultCanvas(swatch.hex, appearance) ? '' : swatch.hex
                )
              }
            >
              {active ? (
                <LuCheck
                  size={16}
                  strokeWidth={3}
                  color={appearance === 'light' ? '#1A202C' : '#FFFFFF'}
                />
              ) : null}
            </Button>
          )
        })}
      </Flex>

      <HStack gap={2}>
        <HStack
          w="10rem"
          px={3}
          minH="2.6rem"
          borderWidth="1px"
          rounded="lg"
          bg="bg.subtle"
        >
          <Text textStyle="sm" color="fg.subtle">
            {t('networks.settings.branding.identity.hex')}
          </Text>
          <Input
            value={value}
            // Named, because "Hex" beside it is a sibling and not a label: a screen reader announced
            // three unlabelled text boxes on this screen, which is also why the test had to reach
            // for them by index.
            aria-label={t(
              `networks.settings.branding.surfaces.hexLabel.${appearance}`
            )}
            placeholder={DEFAULT_CANVAS[appearance]}
            onChange={(event) => onType(event.target.value)}
            onBlur={() => {
              // An emptied field is a decision, not an absence: it means "go back to Communo's",
              // which is what the platform swatch stores. Without this the draft and the page said
              // one thing, the database kept another, and a reload put the old colour back.
              if (value.trim() === '') {
                onPick('')

                return
              }

              // Only a complete value is worth storing, and only one the application can live
              // with: a page belonging to the other colour mode is refused here and refused again
              // by the API, so the field keeps it and the line below says why.
              if (isCompleteHex(value) && !refused) {
                onPick(value.trim())
              }
            }}
            fontFamily="mono"
            border="none"
            bg="transparent"
            px={0}
            _focusVisible={{ boxShadow: 'none' }}
          />
        </HStack>

        <ColorPickerPopover
          value={value}
          fallback={DEFAULT_CANVAS[appearance]}
          appearance={appearance}
          label={t(
            `networks.settings.branding.surfaces.picker.open.${appearance}`
          )}
          refusedLabel={t(
            `networks.settings.branding.surfaces.picker.refused.${appearance}`
          )}
          onChange={onType}
          // Same rule as the swatches: the platform's own colour is stored as nothing.
          onCommit={(picked) =>
            onPick(isDefaultCanvas(picked, appearance) ? '' : picked)
          }
        />
      </HStack>

      {verdict === 'ok' ? null : (
        <HStack gap={1.5} mt={2} align="flex-start">
          <Box color={refused ? 'orange.fg' : 'fg.subtle'} mt="2px">
            {refused ? <LuTriangleAlert size={12} /> : <LuCheck size={12} />}
          </Box>
          <Text textStyle="xs" color={refused ? 'orange.fg' : 'fg.muted'}>
            {t(
              `networks.settings.branding.surfaces.verdict.${VERDICT_KEY[verdict]}`
            )}
          </Text>
        </HStack>
      )}
    </Box>
  )
}
