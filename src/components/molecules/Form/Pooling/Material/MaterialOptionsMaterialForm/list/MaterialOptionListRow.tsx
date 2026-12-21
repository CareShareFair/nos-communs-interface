import { Box, Flex, HStack, Image, Text, VStack } from '@chakra-ui/react'
import type { CSSProperties, MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPackagePlus, LuSettings2, LuTrash2 } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import { Switch } from '@/components/ui/switch'

import type { MaterialOptionListRow } from '../lib/materialOptionsUtils'
import {
  firstMaterialOptionThumbUrl,
  formatMaterialOptionPricingLabel,
} from '../lib/materialOptionsUtils'

/** Left accent when the option is active (booking); gray stripe when paused. */
function materialOptionRowAccentToken(row: MaterialOptionListRow): string {
  switch (row.typename) {
    case 'MaterialOptionAccessory':
      return 'purple.400'
    case 'MaterialOptionBasic':
      return 'blue.400'
    case 'MaterialOptionConsumable':
      return row.consumable ? 'orange.400' : 'teal.400'
    default:
      return 'gray.400'
  }
}

type Props = {
  row: MaterialOptionListRow
  cardBg: string
  cardBorder: string
  cardHoverBg: string
  deleting: boolean
  /** Parent material form is submitting — disable all option switches. */
  formIsSubmitting: boolean
  /** Local ON/OFF until saved with the material form. */
  activeDisplay: boolean
  onRowClick: (row: MaterialOptionListRow) => void
  onStockClick: (row: MaterialOptionListRow, e: MouseEvent) => void
  onDeleteClick: (row: MaterialOptionListRow, e: MouseEvent) => void
  onActiveChange: (row: MaterialOptionListRow, nextActive: boolean) => void
}

export const MaterialOptionsListRowCard = ({
  row: r,
  cardBg,
  cardBorder,
  cardHoverBg,
  deleting,
  formIsSubmitting,
  activeDisplay,
  onRowClick,
  onStockClick,
  onDeleteClick,
  onActiveChange,
}: Props) => {
  const { t } = useTranslation()
  const formatPricing = (row: MaterialOptionListRow) =>
    formatMaterialOptionPricingLabel(row, t)

  const inactiveLeftBorder = useColorModeValue('gray.300', 'gray.600')
  const inactiveRowHoverBg = useColorModeValue('gray.50', 'whiteAlpha.50')
  const leftBorderColor = activeDisplay
    ? materialOptionRowAccentToken(r)
    : inactiveLeftBorder

  const titleColor = activeDisplay ? undefined : 'fg.muted'
  const secondaryTextColor = activeDisplay ? 'fg.muted' : 'fg.subtle'
  const thumbOpacity = activeDisplay ? 1 : 0.55

  return (
    <Box
      role="button"
      tabIndex={0}
      px={4}
      py={3}
      pl={3}
      rounded="lg"
      borderWidth="1px"
      borderColor={cardBorder}
      borderLeftWidth="4px"
      borderLeftColor={leftBorderColor}
      bg={cardBg}
      cursor="pointer"
      transition="background 0.15s ease, border-color 0.15s ease"
      _hover={{
        bg: activeDisplay ? cardHoverBg : inactiveRowHoverBg,
      }}
      onClick={() => onRowClick(r)}
      onKeyDown={(ev) => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault()
          onRowClick(r)
        }
      }}
    >
      <HStack align="flex-start" justify="space-between" gap={3}>
        <HStack align="flex-start" gap={3} flex="1" minW={0}>
          {(() => {
            const thumb = firstMaterialOptionThumbUrl(r.images)
            return thumb ? (
              <Image
                key={thumb}
                src={thumb}
                alt=""
                boxSize="48px"
                rounded="md"
                objectFit="cover"
                flexShrink={0}
                opacity={thumbOpacity}
                transition="opacity 0.15s ease"
              />
            ) : (
              <Flex
                boxSize="48px"
                rounded="md"
                flexShrink={0}
                align="center"
                justify="center"
                bg="bg.muted"
                color="fg.subtle"
                opacity={thumbOpacity}
                transition="opacity 0.15s ease"
                aria-hidden
              >
                <Box as={LuPackagePlus} boxSize="5" />
              </Flex>
            )
          })()}
          <VStack align="start" gap={1} flex="1" minW={0}>
            <Text
              fontWeight="semibold"
              lineClamp={1}
              color={titleColor}
              transition="color 0.15s ease"
            >
              {r.title}
            </Text>
            {r.description ? (
              <Text
                fontSize="sm"
                color={secondaryTextColor}
                lineClamp={2}
                whiteSpace="pre-wrap"
                transition="color 0.15s ease"
              >
                {r.description}
              </Text>
            ) : null}
            <Text
              fontSize="sm"
              color={secondaryTextColor}
              transition="color 0.15s ease"
            >
              {formatPricing(r)}
            </Text>
          </VStack>
        </HStack>
        <HStack gap={2} align="center">
          <Box flexShrink={0} onClick={(e) => e.stopPropagation()}>
            <Switch
              checked={activeDisplay}
              disabled={formIsSubmitting}
              onCheckedChange={(e) => onActiveChange(r, e.checked)}
              aria-label={t('pooling.form.addons.active.aria')}
              colorPalette="green"
              size="lg"
              css={
                {
                  '--switch-width': '3.75rem',
                } as CSSProperties
              }
              trackLabel={{
                on: (
                  <Text
                    as="span"
                    fontSize="10px"
                    fontWeight="bold"
                    lineHeight="1"
                    letterSpacing="wider"
                    userSelect="none"
                  >
                    {t('pooling.form.addons.active.on')}
                  </Text>
                ),
                off: (
                  <Text
                    as="span"
                    fontSize="10px"
                    fontWeight="bold"
                    lineHeight="1"
                    letterSpacing="wider"
                    userSelect="none"
                  >
                    {t('pooling.form.addons.active.off')}
                  </Text>
                ),
              }}
            />
          </Box>
          {(r.typename === 'MaterialOptionConsumable' ||
            r.typename === 'MaterialOptionBasic') &&
          r.hasStockManagement !== false ? (
            <Button
              type="button"
              aria-label={t(
                r.typename === 'MaterialOptionConsumable'
                  ? 'pooling.form.addons.stockDialog.openAriaConsumable'
                  : 'pooling.form.addons.stockDialog.openAriaBasic'
              )}
              size="sm"
              variant="ghost"
              onClick={(e) => onStockClick(r, e)}
            >
              <HStack gap={1}>
                <LuSettings2 size={16} aria-hidden />
                <Text
                  as="span"
                  fontSize="xs"
                  display={{ base: 'none', sm: 'inline' }}
                >
                  {t(
                    r.typename === 'MaterialOptionConsumable'
                      ? 'pooling.form.addons.stockDialog.openShortConsumable'
                      : 'pooling.form.addons.stockDialog.openShortBasic'
                  )}
                </Text>
              </HStack>
            </Button>
          ) : null}
          <Button
            type="button"
            aria-label={t('global:delete')}
            size="sm"
            variant="ghost"
            colorPalette="red"
            loading={deleting}
            onClick={(e) => onDeleteClick(r, e)}
          >
            <LuTrash2 size={18} />
          </Button>
        </HStack>
      </HStack>
    </Box>
  )
}
