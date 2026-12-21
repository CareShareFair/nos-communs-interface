import { Grid, GridItem, HStack, Icon, Text } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuBoxes, LuCalendar, LuRepeat, LuWallet } from 'react-icons/lu'

type BookingShowHeaderKeyFactsProps = {
  startDate: string
  endDate: string
  isRecurring: boolean
  occurrenceCount?: number | null
  requestedQuantity: number
  /** Number of requested variant combinations (COM-247). */
  variantCount?: number
  maxRequestedQuantity?: number | null
  totalPriceInEuros: number
  hasDiscount: boolean
  locale: string
}

const BookingShowHeaderKeyFactsBase = ({
  startDate,
  endDate,
  isRecurring,
  occurrenceCount,
  requestedQuantity,
  variantCount = 0,
  maxRequestedQuantity,
  totalPriceInEuros,
  hasDiscount,
  locale,
}: BookingShowHeaderKeyFactsProps) => {
  const { t } = useTranslation()

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr)
    return d.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const facts = [
    {
      icon: LuCalendar,
      label: t('pooling.booking.show.keyFacts.dates'),
      value: formatDate(startDate),
      sub: startDate !== endDate ? `→ ${formatDate(endDate)}` : null,
    },
    {
      icon: LuRepeat,
      label: t('pooling.booking.show.keyFacts.type'),
      value: isRecurring
        ? t('pooling.booking.show.keyFacts.recurring')
        : t('pooling.booking.show.keyFacts.oneOff'),
      sub:
        isRecurring && occurrenceCount
          ? t('pooling.booking.show.keyFacts.occurrences', {
              count: occurrenceCount,
            })
          : null,
    },
    {
      icon: LuBoxes,
      label: t('pooling.booking.show.keyFacts.units'),
      value: maxRequestedQuantity
        ? `${requestedQuantity} / ${maxRequestedQuantity}`
        : String(requestedQuantity),
      sub:
        variantCount > 0
          ? // Two parts, each with its own plural: "3 réservées · 1 variante".
            `${t('pooling.booking.show.keyFacts.variantsReserved', {
              count: requestedQuantity,
            })} · ${t('pooling.booking.show.keyFacts.variantsCount', {
              count: variantCount,
            })}`
          : t('pooling.booking.show.keyFacts.reserved'),
    },
    {
      icon: LuWallet,
      label: t('pooling.booking.show.keyFacts.price'),
      value: moneyFormat(totalPriceInEuros, locale),
      sub: hasDiscount ? t('pooling.booking.counterProposal.accepted') : null,
    },
  ]

  return (
    <Grid
      // Nos Communs patch (14 December 2026): two columns on a phone, the price was cut off.
      templateColumns={{
        base: 'repeat(2, minmax(0, 1fr))',
        md: 'repeat(4, 1fr)',
      }}
      gap={0}
      mt={5}
      borderWidth="1px"
      borderRadius="3xl"
      overflow="hidden"
    >
      {facts.map((fact, i) => (
        <GridItem
          key={i}
          px={4}
          py={3}
          borderRightWidth={{
            base: i % 2 === 0 ? '1px' : 0,
            md: i < facts.length - 1 ? '1px' : 0,
          }}
          borderBottomWidth={{ base: i < facts.length - 2 ? '1px' : 0, md: 0 }}
          borderColor="border.muted"
        >
          <HStack gap={1} mb={1}>
            <Icon as={fact.icon} boxSize={3} color="fg.subtle" />
            <Text
              fontSize="xs"
              fontWeight="bold"
              textTransform="uppercase"
              letterSpacing="wider"
              color="fg.subtle"
            >
              {fact.label}
            </Text>
          </HStack>
          <Text fontSize="sm" fontWeight="semibold" color="fg">
            {fact.value}
            {fact.sub && (
              <Text
                as="span"
                fontSize="xs"
                color="fg.muted"
                ml={1}
                fontWeight="normal"
              >
                {fact.sub}
              </Text>
            )}
          </Text>
        </GridItem>
      ))}
    </Grid>
  )
}

export const BookingShowHeaderKeyFacts = memo(BookingShowHeaderKeyFactsBase)
