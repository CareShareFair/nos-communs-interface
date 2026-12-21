import { Box, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'

import { OwnerChain } from './OwnerChain'
import { StockAlternativeNote } from './StockAlternativeNote'
import type { StockCombination, StockNeedKind } from './stockCombination'
import { noOwners, type OwnerOf } from './stockOwners'
import { stockBannerText, stockUnit } from './stockText'

/** Theme tokens only, so a white-label palette and the dark mode apply (AA in both). */
const TONES: Record<
  StockNeedKind,
  { bg: string; borderColor: string; badgeBg: string; badgeColor: string }
> = {
  single: {
    bg: 'green.subtle',
    borderColor: 'green.emphasized',
    badgeBg: 'green.solid',
    badgeColor: 'green.contrast',
  },
  combined: {
    bg: 'yellow.subtle',
    borderColor: 'yellow.emphasized',
    badgeBg: 'fg',
    badgeColor: 'bg',
  },
  insufficient: {
    bg: 'red.subtle',
    borderColor: 'red.emphasized',
    badgeBg: 'red.solid',
    badgeColor: 'red.contrast',
  },
}

type Props = {
  /** Null while the combination loads or when there is nothing to say: the live region stays. */
  combination: StockCombination | null
  kind: StockNeedKind | null
  /**
   * Stacked whatever the viewport: the narrow results column of the map view leaves no room
   * for the badge, the text and the button side by side.
   */
  compact?: boolean
  /** The logo or avatar of who lends each line (`stockOwners` of the page's hits). */
  ownerOf?: OwnerOf
  /** "See the material" (green) or "See the combination" / "See the options". */
  onAction: (kind: StockNeedKind) => void
  /** Opens the preview of a material: the single pickup offered beside a combination. */
  onOpenMaterial?: (slug: string, trigger: HTMLElement) => void
}

/**
 * The verdict on the quantity looked for, above the results (US-27): green when a single pickup
 * is kept ("1 material covers your 40 units on its own, 2.4 km away."), yellow when several are
 * ("2 pickups, 24 km loop." then the row of their avatars, the units taken over each,
 * "→ 40 units · free", and the single pickup they beat, if any: "Or a single pickup: …"), red
 * when even together they fall short ("8 units missing…").
 * A polite live region (`role=status`), present before its content arrives so the verdict is
 * announced when it does.
 */
export const StockNeedBanner = ({
  combination,
  kind,
  compact = false,
  ownerOf = noOwners,
  onAction,
  onOpenMaterial,
}: Props) => {
  const { t, i18n } = useTranslation()
  const text =
    combination && kind
      ? stockBannerText(combination, kind, {
          t,
          locale: i18n?.language ?? 'fr',
          unit: stockUnit(t),
        })
      : null
  const tone = kind ? TONES[kind] : null
  const alternative =
    kind === 'combined' && onOpenMaterial ? combination?.alternative : null

  return (
    <Box role="status" aria-live="polite" data-testid="stock-need-banner">
      {text && tone && kind && combination && (
        <Stack
          direction={compact ? 'column' : { base: 'column', md: 'row' }}
          align={compact ? 'flex-start' : { base: 'flex-start', md: 'center' }}
          gap={compact ? 3 : { base: 3, md: 4 }}
          mb={4}
          px={compact ? 4 : { base: 4, md: 5 }}
          py={4}
          rounded="2xl"
          borderWidth="2px"
          bg={tone.bg}
          borderColor={tone.borderColor}
          color="fg"
          data-kind={kind}
          data-compact={compact || undefined}
        >
          {!compact && (
            <Text
              as="span"
              data-testid="stock-need-badge"
              display={{ base: 'none', md: 'inline-flex' }}
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              minW="10"
              h="10"
              px={2}
              rounded="lg"
              fontWeight="bold"
              bg={tone.badgeBg}
              color={tone.badgeColor}
              aria-hidden
            >
              {combination.needed}
            </Text>
          )}
          <Stack flex="1" minW={0} gap={2}>
            <Text textStyle="sm">
              <Text as="strong" fontWeight="bold">
                {text.lead}
              </Text>
              {text.detail && <> {text.detail}</>}
            </Text>
            {text.chain && (
              <OwnerChain
                lines={combination.lines}
                ownerOf={ownerOf}
                chain={text.chain}
                ring={tone.bg}
              />
            )}
            {alternative && onOpenMaterial && (
              <StockAlternativeNote
                alternative={alternative}
                renderName={(name) => (
                  <Button
                    variant="plain"
                    h="auto"
                    minW={0}
                    p={0}
                    verticalAlign="baseline"
                    whiteSpace="normal"
                    textAlign="start"
                    fontWeight="semibold"
                    color="fg"
                    textDecoration="underline"
                    textUnderlineOffset="3px"
                    onClick={(event) =>
                      onOpenMaterial(alternative.slug, event.currentTarget)
                    }
                  >
                    {name}
                  </Button>
                )}
              />
            )}
          </Stack>
          <Button
            flexShrink={0}
            minH="11"
            rounded="full"
            bg="fg"
            color="bg"
            fontWeight="bold"
            _hover={{ opacity: 0.9 }}
            onClick={() => onAction(kind)}
          >
            {text.action}
          </Button>
        </Stack>
      )}
    </Box>
  )
}
