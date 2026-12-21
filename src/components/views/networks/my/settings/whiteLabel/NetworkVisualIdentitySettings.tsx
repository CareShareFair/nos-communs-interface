import { useMutation } from '@apollo/client/react'
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Input,
  Separator,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCheck, LuPencil, LuTrash2, LuTriangleAlert } from 'react-icons/lu'

import { isCompleteHex } from '@/components/molecules/ColorPicker/colorHex'
import { ColorPickerPopover } from '@/components/molecules/ColorPicker/ColorPickerPopover'
import { Alert } from '@/components/ui/alert'
import { FileUploadDropzone, FileUploadRoot } from '@/components/ui/file-upload'
import { toaster } from '@/components/ui/toaster'
import { Tooltip } from '@/components/ui/tooltip'
import { useBranding } from '@/contexts/BrandingContext'
import { UpdateNetworkBrandingDocument } from '@/graphql/api/generated'
import { applyBrandRamp, paintsCurrentPage } from '@/theme/applyBrandRamp'
import { deriveOnBrandOptions, type OnBrandOption } from '@/theme/brandRamp'

import { COMMUNO_YELLOW, useBrandDraft } from './brandDraft'
import { BRAND_SWATCHES } from './brandSwatches'

/** One of the marks, as the design lays them out. */
interface Slot {
  key:
    | 'logo'
    | 'squareIcon'
    | 'emailLogo'
    | 'cover'
    | 'emailFooterLogo'
    | 'favicon'
  contentUrl?: string | null
  /** Preview box, in pixels — the design's own proportions for each mark. */
  width: number
  height: number
  accept: string
  formats: string
  size: string
  ratio: string
}

interface Branding {
  primaryColor?: string | null
  logo?: { contentUrl?: string | null } | null
  squareIcon?: { contentUrl?: string | null } | null
  emailLogo?: { contentUrl?: string | null } | null
  cover?: { contentUrl?: string | null } | null
  emailFooterLogo?: { contentUrl?: string | null } | null
  favicon?: { contentUrl?: string | null } | null
}

/**
 * "Identité visuelle": the colour and the marks a dedicated space wears.
 *
 * The colour is stored as typed and applied through the brand ramp, so the pinned preview
 * shows the real thing rather than an approximation — in either theme, because a network picks
 * once and its members read in both.
 *
 * Saving is per field rather than behind one button: an upload is already a deliberate act,
 * and a colour that only applies after finding a Save button is a colour people believe is
 * broken. The design's header carries "Modifications enregistrées automatiquement" for the
 * same reason.
 */
export const NetworkVisualIdentitySettings = ({
  networkIri,
  slug,
  branding,
  onSaved,
  children,
}: {
  networkIri: string
  /** The network being configured, to tell "my own space" from "someone's space, from outside". */
  slug: string
  branding: Branding
  onSaved: () => void
  /**
   * The page-background section, rendered between the colour and the marks.
   *
   * Passed in rather than imported here because the two are one decision to an administrator and
   * two components to this file, which is already long enough to be the reason a feature ends up
   * somewhere it does not belong.
   */
  children?: React.ReactNode
}) => {
  const { t } = useTranslation()
  const { color: hex, textColor, patch } = useBrandDraft()
  const space = useBranding()

  const paintsThisPage = paintsCurrentPage(space, slug)

  /**
   * Repaint as the colour is chosen — but only where the colour belongs.
   *
   * Inside the space, the ramp normally arrives in the document head, which is right for the
   * first paint and useless for the one person actively moving the picker: they were choosing a
   * colour and watching a yellow page, waiting out a cache to see whether it took. Writing the
   * variables onto `:root` puts every `brand.*` token on the new hue in the same frame.
   *
   * From the shared platform it is the wrong page to repaint. An admin who configures a network
   * from communo.app is looking at Communo — repainting its buttons, tabs and focus rings in a
   * customer's colour changes an interface that is not the one being configured, and leaves it
   * that way until the next full load. The preview panel is where the answer belongs, and it
   * reads the same draft, so it follows the picker either way.
   */
  const setHex = (value: string) => {
    // The tone goes with the colour it was chosen for. Keeping it would leave a label picked
    // against a blue sitting on a green — readable by luck, if at all.
    patch({ color: value, textColor: '' })

    if (paintsThisPage) {
      applyBrandRamp(value)
    }
  }

  const setTextColor = (value: string) => {
    patch({ textColor: value })

    if (paintsThisPage) {
      applyBrandRamp(hex, value)
    }
  }

  const toneOptions = deriveOnBrandOptions(hex)

  const [update, { loading }] = useMutation(UpdateNetworkBrandingDocument, {
    onCompleted: () => onSaved(),
    onError: (error) => toaster.create({ type: 'error', title: error.message }),
  })

  const save = (input: Record<string, unknown>) =>
    void update({ variables: { input: { id: networkIri, ...input } } })

  // Read from the draft, not from the server's answer. Ticking the swatch that was *saved*
  // meant the tick arrived with the round-trip — a second after the click, on a page that had
  // already repainted itself in the new colour. The person had chosen; only the checkbox had
  // not heard yet.
  //
  // It also makes the hex field and the swatches agree: typing a colour by hand ticks its
  // swatch, which reading the stored value could only do one save later.
  const selected = hex.trim().toUpperCase() || null

  const slots: Slot[] = [
    {
      key: 'logo',
      // Reads the relation again, which it could not do before the API separated the two marks.
      // This slot used to be pinned to null on purpose: `logo` then held the network's *avatar*,
      // square by nature, and drawing it in a frame built for a 4:1 wordmark told every network
      // it already had a main logo and a badly proportioned one.
      //
      // The column now holds either nothing or the header composed at activation — the platform's
      // wordmark, ten pixels, the network's mark — so hiding it would hide the very image the
      // space was opened with.
      contentUrl: branding.logo?.contentUrl,
      width: 148,
      height: 44,
      accept: 'image/svg+xml,image/png',
      formats: 'SVG · PNG',
      size: '512 × 128 px',
      ratio: '4:1',
    },
    {
      key: 'squareIcon',
      // No fallback to `logo` any more, and reinstating one would now be the bug it used to fix:
      // every network's square mark was migrated into this relation, and what sits in `logo` is
      // a horizontal lockup that has no business in a 1:1 frame.
      contentUrl: branding.squareIcon?.contentUrl,
      width: 62,
      height: 62,
      accept: 'image/svg+xml,image/png',
      formats: 'SVG · PNG',
      size: '512 × 512 px',
      ratio: '1:1',
    },
    {
      key: 'emailLogo',
      contentUrl: branding.emailLogo?.contentUrl,
      width: 148,
      height: 40,
      accept: 'image/png',
      formats: 'PNG',
      size: '600 × 160 px',
      ratio: '3,75:1',
    },
    {
      key: 'cover',
      contentUrl: branding.cover?.contentUrl,
      width: 148,
      height: 78,
      accept: 'image/png,image/jpeg',
      formats: 'JPG · PNG',
      size: '1200 × 630 px',
      ratio: '1,91:1',
    },
    {
      key: 'emailFooterLogo',
      contentUrl: branding.emailFooterLogo?.contentUrl,
      width: 148,
      height: 40,
      accept: 'image/svg+xml,image/png',
      formats: 'SVG · PNG',
      size: '512 × 128 px',
      ratio: '4:1',
    },
    {
      key: 'favicon',
      // Its own slot rather than a reuse of the square icon: the two are square for different
      // reasons. An avatar is read at 40px beside a name that does most of the work; a favicon is
      // read at 16px in a row of twenty other tabs, and marks that survive the first often do not
      // survive the second. Empty here means the square icon stands in, so nobody has to fill it.
      contentUrl: branding.favicon?.contentUrl,
      width: 32,
      height: 32,
      // No SVG: Safari still refuses one as a tab icon. ICO is antique and still what a designer
      // hands over, so refusing it would mean asking someone to convert a file every browser has
      // understood since 1999.
      accept: 'image/png,image/x-icon,image/vnd.microsoft.icon,.ico',
      formats: 'PNG · ICO',
      size: '64 × 64 px',
      ratio: '1:1',
    },
  ]

  const filled = slots.filter((slot) => Boolean(slot.contentUrl)).length

  return (
    <Stack gap={5}>
      <Box>
        <Box>
          <Box>
            <Text fontWeight="semibold" textStyle="sm" mb={2}>
              {t('networks.settings.branding.identity.colorTitle')}
            </Text>

            <Flex gap={2} wrap="wrap" mb={3}>
              {BRAND_SWATCHES.map((swatch) => {
                const active = swatch === selected

                return (
                  // A real button, not a styled Flex: these are eight choices someone has to
                  // be able to reach with a keyboard and hear announced, and `aria-pressed`
                  // means nothing on a div.
                  <Button
                    key={swatch}
                    type="button"
                    variant="plain"
                    aria-label={swatch}
                    aria-pressed={active}
                    w="38px"
                    h="38px"
                    minW="38px"
                    p={0}
                    rounded="lg"
                    bg={swatch}
                    flexShrink={0}
                    borderWidth="2px"
                    borderColor={active ? 'fg' : 'transparent'}
                    boxShadow={active ? `0 0 0 3px ${swatch}66` : undefined}
                    _hover={{ bg: swatch }}
                    onClick={() => {
                      setHex(swatch)
                      save({ primaryColor: swatch })
                    }}
                  >
                    {active ? (
                      <LuCheck size={17} strokeWidth={3} color="#fff" />
                    ) : null}
                  </Button>
                )
              })}
            </Flex>

            {toneOptions.length > 0 ? (
              <Box mb={3}>
                <Text textStyle="xs" color="fg.subtle" mb={1.5}>
                  {t('networks.settings.branding.identity.toneTitle')}
                </Text>

                <Flex gap={2} wrap="wrap">
                  {toneOptions.map((option, index) => (
                    <ToneOption
                      key={option.hex}
                      option={option}
                      background={hex || COMMUNO_YELLOW}
                      // Nobody having chosen, the best-scoring tone is the one in use — and it is
                      // first, because the options come out sorted.
                      active={
                        textColor === option.hex ||
                        (textColor === '' && index === 0)
                      }
                      onSelect={() => {
                        setTextColor(option.hex)
                        save({ primaryTextColor: option.hex })
                      }}
                    />
                  ))}
                </Flex>
              </Box>
            ) : null}

            <Flex gap={2} align="center" wrap="wrap">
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
                  value={hex}
                  onChange={(event) => setHex(event.target.value)}
                  onBlur={() => {
                    // Only a complete value is worth storing: saving on every keystroke
                    // would paint the product three unreadable colours on the way to the
                    // intended one.
                    if (isCompleteHex(hex) && hex.toUpperCase() !== selected) {
                      save({ primaryColor: hex.trim() })
                    }
                  }}
                  placeholder="#7C5CFF"
                  fontFamily="mono"
                  border="none"
                  bg="transparent"
                  px={0}
                  _focusVisible={{ boxShadow: 'none' }}
                />
              </HStack>

              {/* Free, unlike the page pickers: any hue makes a ramp, and the tones above are
                  what keeps a label readable on whatever this lands on. */}
              <ColorPickerPopover
                value={hex}
                fallback={COMMUNO_YELLOW}
                label={t('networks.settings.branding.identity.picker.open')}
                onChange={setHex}
                onCommit={(value) => save({ primaryColor: value })}
              />

              {/* The contrast verdict lived here and said "faible sur l'un des deux fonds"
                  without saying which, by how much, or what to do — a warning nobody could act
                  on, next to a colour someone had just chosen on purpose. It is gone until it
                  can name the failing pair and propose a shade that passes. */}
            </Flex>

            <Box mt={3}>
              <Alert status="info" title="">
                {t('networks.settings.branding.identity.colorNote')}
              </Alert>
            </Box>
          </Box>
        </Box>
      </Box>

      {children === undefined ? null : (
        <>
          <Separator />
          {children}
        </>
      )}

      <Separator />

      <Box>
        <HStack mb={3}>
          <Text fontWeight="semibold" textStyle="sm">
            {t('networks.settings.branding.identity.marksTitle')}
          </Text>
          <Badge variant="subtle">
            {t('networks.settings.branding.identity.marksFilled', {
              filled,
              total: slots.length,
            })}
          </Badge>
        </HStack>

        <Stack gap={3}>
          {slots.map((slot) => (
            <MarkSlot
              key={slot.key}
              slot={slot}
              busy={loading}
              onPick={(file) => save({ [slot.key]: file })}
              onRemove={() =>
                save({
                  [`remove${slot.key[0].toUpperCase()}${slot.key.slice(1)}`]: true,
                })
              }
            />
          ))}
        </Stack>
      </Box>
    </Stack>
  )
}

const MarkSlot = ({
  slot,
  busy,
  onPick,
  onRemove,
}: {
  slot: Slot
  busy: boolean
  onPick: (file: File) => void
  onRemove: () => void
}) => {
  const { t } = useTranslation()
  const label = t(`networks.settings.branding.identity.slot.${slot.key}.title`)

  return (
    <Flex
      gap={3}
      p={3.5}
      rounded="xl"
      bg="bg.subtle"
      borderWidth="1px"
      borderStyle={slot.contentUrl ? 'solid' : 'dashed'}
      borderColor={slot.contentUrl ? 'border' : 'border.emphasized'}
      align="flex-start"
    >
      <Flex
        w={`${slot.width}px`}
        h={`${slot.height}px`}
        flexShrink={0}
        rounded="md"
        align="center"
        justify="center"
        overflow="hidden"
        bg={slot.contentUrl ? 'bg.panel' : undefined}
      >
        {slot.contentUrl ? (
          <img
            src={slot.contentUrl}
            alt={label}
            style={{
              maxWidth: '100%',
              maxHeight: '100%',
              objectFit: 'contain',
            }}
          />
        ) : (
          <FileUploadRoot
            accept={slot.accept}
            maxFiles={1}
            disabled={busy}
            onFileAccept={(details) => {
              const file = details.files[0]
              if (file) onPick(file)
            }}
          >
            <FileUploadDropzone
              label={t('networks.settings.branding.identity.drop')}
              minH={`${slot.height}px`}
              w={`${slot.width}px`}
              p={1.5}
              gap={1}
            />
          </FileUploadRoot>
        )}
      </Flex>

      <Box flex="1" minW={0}>
        <HStack gap={2}>
          <Text textStyle="sm" fontWeight="bold">
            {label}
          </Text>
          {slot.contentUrl ? (
            <LuCheck size={13} color="var(--chakra-colors-green-fg)" />
          ) : null}
        </HStack>
        <Text textStyle="xs" color="fg.muted" mt={1} mb={2}>
          {t(`networks.settings.branding.identity.slot.${slot.key}.help`)}
        </Text>
        <Flex gap={1} wrap="wrap">
          {[slot.formats, slot.size, slot.ratio].map((chip) => (
            <Box
              key={chip}
              px={1.5}
              py={0.5}
              rounded="sm"
              bg="bg.panel"
              borderWidth="1px"
            >
              <Text fontFamily="mono" fontSize="10px" color="fg.subtle">
                {chip}
              </Text>
            </Box>
          ))}
        </Flex>
        {slot.contentUrl ? (
          <HStack gap={3} mt={2}>
            <FileUploadRoot
              accept={slot.accept}
              maxFiles={1}
              disabled={busy}
              onFileAccept={(details) => {
                const file = details.files[0]
                if (file) onPick(file)
              }}
            >
              <Button variant="plain" size="xs" px={0} color="fg.muted">
                <LuPencil size={11} />
                {t('networks.settings.branding.identity.replace')}
              </Button>
            </FileUploadRoot>
            <Button
              variant="plain"
              size="xs"
              px={0}
              color="red.fg"
              onClick={onRemove}
              disabled={busy}
            >
              <LuTrash2 size={11} />
              {t('networks.settings.branding.identity.remove')}
            </Button>
          </HStack>
        ) : null}
      </Box>
    </Flex>
  )
}

/**
 * One of the four label tones, as a swatch of the brand colour with the label written on it.
 *
 * Shown as what it is rather than as a colour chip: the question is not "do I like this grey",
 * it is "can I read this on my colour", and only the pairing answers that. The tooltip carries
 * the measurement, because a ratio is the one thing an eye cannot judge and a public buyer will
 * eventually ask for.
 */
export const ToneOption = ({
  option,
  background,
  active,
  onSelect,
}: {
  option: OnBrandOption
  background: string
  active: boolean
  onSelect: () => void
}) => {
  const { t } = useTranslation()

  const grade = t(
    `networks.settings.branding.identity.tone.grade.${option.grade}`
  )

  // Below AA for text, which is what a label on a button is. `ui` clears the 3:1 that WCAG asks
  // of an interface component and no more, so it is a legitimate choice and still worth flagging:
  // it holds for a large bold label and not for the small print beside it.
  const fallsShort = option.grade === 'ui' || option.grade === 'poor'

  return (
    <Tooltip
      content={t('networks.settings.branding.identity.tone.hint', {
        ratio: option.ratio.toFixed(1),
        grade,
      })}
    >
      <Button
        type="button"
        variant="plain"
        aria-pressed={active}
        aria-label={t('networks.settings.branding.identity.tone.label', {
          ratio: option.ratio.toFixed(1),
          grade,
        })}
        onClick={onSelect}
        position="relative"
        h="42px"
        minW="72px"
        px={3}
        rounded="lg"
        bg={background}
        color={option.hex}
        flexShrink={0}
        borderWidth="2px"
        borderColor={active ? 'fg' : 'transparent'}
        _hover={{ bg: background }}
      >
        <Text textStyle="sm" fontWeight="bold">
          Aa
        </Text>

        {/*
          The badge says two things at once, which is why it is one badge and not two: that this
          is the tone in use, and whether it holds up. A tick on a tone measuring 2.8:1 would be
          the screen agreeing with a choice it can see is unreadable.
        */}
        {active ? (
          <Badge
            position="absolute"
            top="-7px"
            right="-7px"
            size="xs"
            rounded="full"
            px={1}
            colorPalette={fallsShort ? 'orange' : 'green'}
          >
            {fallsShort ? (
              <LuTriangleAlert size={11} strokeWidth={3} />
            ) : (
              <LuCheck size={11} strokeWidth={3} />
            )}
          </Badge>
        ) : null}
      </Button>
    </Tooltip>
  )
}
