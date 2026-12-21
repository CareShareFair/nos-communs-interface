import { Box, Flex, HStack, Image, Text, VStack } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import { useTranslation } from 'react-i18next'

import { useColorModeValue } from '@/components/ui/color-mode'
import { RadioCardItem, RadioCardRoot } from '@/components/ui/radio-card'
import { StepperInput } from '@/components/ui/stepper-input'
import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link as RouterLink } from '@/routing'
import { BOOKING_MATERIAL_OPTION_NO_STEPPER_CAP } from '@/utils/bookingMaterialOptionQuantityCap'

import { bookingMaterialOptionPricingHint } from './pricingHint'
import type { BookingMaterialOptionItem } from './types'

export type BookingMaterialOptionCardProps = {
  option: BookingMaterialOptionItem
  quantity: number
  min: number
  max: number
  /** Qty already reserved on overlapping bookings for the selected period (estimate constraints). */
  overlapReserved?: number
  allowQuantityEdit: boolean
  readOnly: boolean
  omitReadOnlyChoiceCaption: boolean
  /** Number of recurring occurrences; when > 1, shows total across all occurrences. */
  occurrenceCount?: number
  onQuantityCommit: (optionId: string, next: number) => void
}

export const BookingMaterialOptionCard = ({
  option: n,
  quantity: q,
  min,
  max,
  overlapReserved = 0,
  allowQuantityEdit,
  readOnly,
  omitReadOnlyChoiceCaption,
  occurrenceCount,
  onQuantityCommit,
}: BookingMaterialOptionCardProps) => {
  const { t, i18n } = useTranslation()
  const cardBg = useColorModeValue('white', 'gray.900')
  const cardBorder = useColorModeValue('gray.200', 'whiteAlpha.200')
  const thumbBg = useColorModeValue('gray.100', 'whiteAlpha.100')

  const hint = bookingMaterialOptionPricingHint(n, t, i18n.language)
  const lineSubtotalText =
    n.lineTotalCents != null && n.lineTotalCents > 0
      ? t('pooling.booking.addons.lineSubtotal', {
          amount: moneyFormat(n.lineTotalCents / 100, i18n.language),
        })
      : null

  const totalAcrossOccurrencesText =
    occurrenceCount != null && occurrenceCount > 1 && q > 0
      ? t('pooling.booking.addons.totalAcrossOccurrences', {
          total: occurrenceCount * q,
          count: occurrenceCount,
          perOccurrence: q,
        })
      : null
  const hasStock = n.hasStockManagement !== false
  const isOptional = n.optional !== false
  const simpleMode = !hasStock
  const isAccessorySimpleOptional =
    simpleMode && isOptional && Boolean(n.linkedMaterialSlug?.trim())
  const inclusionDelta = n.accessoryInclusionDeltaEuros
  const showInclusionPriceDelta =
    isAccessorySimpleOptional && inclusionDelta != null && inclusionDelta > 0

  const physicalStock = n.stockQuantity ?? null
  const reservedOnPeriod = Math.max(0, overlapReserved)
  const projectedPeriodStock =
    physicalStock != null ? Math.max(0, physicalStock - reservedOnPeriod) : null
  const hideStockLabelConsumableBeyondProjected =
    n.consumable === true && n.allowBookingBeyondProjectedStock === true
  const showStockInlineLabel =
    allowQuantityEdit &&
    !simpleMode &&
    physicalStock != null &&
    !hideStockLabelConsumableBeyondProjected
  const stockLabelUsesSplit =
    projectedPeriodStock != null &&
    physicalStock != null &&
    projectedPeriodStock < physicalStock

  const accessoryRadioLabel = (isIncludedCard: boolean) => {
    const title = isIncludedCard
      ? t('pooling.booking.addons.included')
      : t('pooling.booking.addons.notIncluded')
    let impact: string | null = null
    if (isIncludedCard && showInclusionPriceDelta && inclusionDelta != null) {
      impact = `+${moneyFormat(inclusionDelta, i18n.language)}`
    }
    return (
      <VStack align="start" gap={0.5}>
        <Text as="div" fontSize="sm" fontWeight="medium">
          {title}
        </Text>
        <Box minH="1.35em" w="full">
          {impact ? (
            <Text as="div" fontSize="xs" fontWeight="semibold" color="fg.muted">
              {impact}
            </Text>
          ) : null}
        </Box>
      </VStack>
    )
  }

  return (
    <Box
      p={4}
      bg={cardBg}
      borderRadius="xl"
      borderWidth="1px"
      borderColor={cardBorder}
      shadow="xs"
    >
      <HStack align="flex-start" gap={3}>
        <Box
          flexShrink={0}
          w="64px"
          h="64px"
          rounded="lg"
          overflow="hidden"
          bg={thumbBg}
        >
          {n.previewImageUrl ? (
            <Image
              src={n.previewImageUrl}
              alt=""
              w="full"
              h="full"
              objectFit="cover"
            />
          ) : null}
        </Box>
        <VStack align="stretch" gap={2} flex="1" minW={0}>
          <Text as="div" fontWeight="semibold" fontSize="sm" lineClamp={2}>
            {n.linkedMaterialSlug?.trim() ? (
              <RouterLink
                to={generatePath(PoolingRoutes.Show, {
                  slug: n.linkedMaterialSlug.trim(),
                })}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Box
                  as="span"
                  color="brand.fg"
                  fontWeight="semibold"
                  textDecoration="underline"
                  textUnderlineOffset="2px"
                  _dark={{ color: 'blue.300' }}
                  _hover={{
                    color: 'blue.600',
                    _dark: { color: 'blue.200' },
                  }}
                >
                  {n.title}
                </Box>
              </RouterLink>
            ) : (
              n.title
            )}
            {n.consumable ? (
              <Text
                as="span"
                color="fg.muted"
                fontWeight="normal"
                fontSize="xs"
                ms={2}
              >
                ({t('pooling.booking.addons.consumable')})
              </Text>
            ) : null}
          </Text>
          {n.description ? (
            <Text fontSize="xs" color="fg.muted" lineClamp={3}>
              {n.description}
            </Text>
          ) : null}
          {hint || lineSubtotalText ? (
            <Flex
              justify="space-between"
              align="baseline"
              gap={2}
              w="full"
              wrap="wrap"
            >
              {hint ? (
                <Text
                  fontSize="xs"
                  fontWeight="medium"
                  color="fg.subtle"
                  flex="1"
                  minW={0}
                >
                  {hint}
                </Text>
              ) : (
                <Box flex="1" minW={0} />
              )}
              {lineSubtotalText ? (
                <Text
                  fontSize="xs"
                  color="fg.muted"
                  fontWeight="medium"
                  flexShrink={0}
                >
                  {lineSubtotalText}
                </Text>
              ) : null}
            </Flex>
          ) : null}
          {totalAcrossOccurrencesText ? (
            <Text
              fontSize="xs"
              color="brand.fg"
              _dark={{ color: 'blue.300' }}
              fontWeight="medium"
            >
              {totalAcrossOccurrencesText}
            </Text>
          ) : null}
          {simpleMode && !isOptional ? (
            <Text fontSize="xs" fontStyle="italic" color="fg.muted" pt={1}>
              {t('pooling.booking.addons.requiredInclusion')}
            </Text>
          ) : (
            <VStack align="stretch" gap={2} pt={1} w="full">
              {!(simpleMode && isOptional && isAccessorySimpleOptional) &&
              simpleMode ? (
                <Text fontSize="sm" color="fg.muted">
                  {t('pooling.booking.addons.inclusionChoice')}
                </Text>
              ) : null}
              {allowQuantityEdit && simpleMode && isOptional ? (
                <RadioCardRoot
                  size="md"
                  value={String(Math.min(1, Math.max(0, q)))}
                  onValueChange={(e) => {
                    const v = e.value === '1' ? 1 : 0
                    const clamped = Math.max(min, Math.min(max, v))
                    onQuantityCommit(n.id, clamped)
                  }}
                  width="100%"
                >
                  <Flex
                    gap={3}
                    wrap="wrap"
                    direction={{ base: 'column', sm: 'row' }}
                  >
                    <RadioCardItem
                      value="0"
                      label={
                        isAccessorySimpleOptional
                          ? accessoryRadioLabel(false)
                          : t('pooling.booking.addons.notIncluded')
                      }
                      description={
                        isAccessorySimpleOptional
                          ? undefined
                          : t('pooling.booking.addons.notIncludedHint')
                      }
                    />
                    <RadioCardItem
                      value="1"
                      label={
                        isAccessorySimpleOptional
                          ? accessoryRadioLabel(true)
                          : t('pooling.booking.addons.included')
                      }
                      description={
                        isAccessorySimpleOptional
                          ? undefined
                          : t('pooling.booking.addons.includedHint')
                      }
                    />
                  </Flex>
                </RadioCardRoot>
              ) : allowQuantityEdit && !simpleMode ? (
                <HStack align="center" gap={2} flexWrap="wrap" w="full">
                  <Text
                    fontSize="sm"
                    color="fg.muted"
                    whiteSpace="nowrap"
                    flexShrink={0}
                  >
                    {t('pooling.booking.addons.quantity')}:
                  </Text>
                  <StepperInput
                    min={min}
                    max={max}
                    value={String(q)}
                    onValueChange={(details) => {
                      const num = Number.isNaN(details.valueAsNumber)
                        ? min
                        : details.valueAsNumber
                      const v = Math.max(min, Math.min(max, Math.round(num)))
                      onQuantityCommit(n.id, v)
                    }}
                    aria-label={t('pooling.booking.addons.quantityAria', {
                      title: n.title,
                    })}
                  />
                  {showStockInlineLabel ? (
                    <Text
                      as="span"
                      fontSize="xs"
                      color="fg.muted"
                      whiteSpace="nowrap"
                      flexShrink={0}
                    >
                      {stockLabelUsesSplit
                        ? t('pooling.booking.addons.stockAvailableSplit', {
                            available: projectedPeriodStock,
                            total: physicalStock,
                          })
                        : t('pooling.booking.addons.stockAvailableSimple', {
                            count: physicalStock,
                          })}
                    </Text>
                  ) : max > min &&
                    max < BOOKING_MATERIAL_OPTION_NO_STEPPER_CAP ? (
                    <Text
                      as="span"
                      fontSize="xs"
                      color="fg.muted"
                      whiteSpace="nowrap"
                      flexShrink={0}
                    >
                      {t('pooling.booking.addons.quantityMaxHint', { max })}
                    </Text>
                  ) : null}
                </HStack>
              ) : omitReadOnlyChoiceCaption &&
                readOnly &&
                simpleMode &&
                isOptional ? null : (
                <Text fontSize="xs" fontWeight="semibold">
                  {simpleMode
                    ? q >= 1
                      ? t('pooling.booking.addons.included')
                      : t('pooling.booking.addons.notIncluded')
                    : t('pooling.booking.addons.quantityInline', {
                        count: q,
                      })}
                </Text>
              )}
            </VStack>
          )}
        </VStack>
      </HStack>
    </Box>
  )
}
