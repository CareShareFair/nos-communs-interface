import { Box, HStack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuTriangleAlert } from 'react-icons/lu'

import type { StockCombination } from './stockCombination'
import {
  dailyPrice,
  formatKm,
  loopLength,
  STOCK_KEY,
  stockUnit,
  takenQuantity,
} from './stockText'

type Props = {
  /** The combination as the API gave it. */
  combination: StockCombination
  /** The same, without the lines left out (`withoutLines`): what is recapped. */
  effective: StockCombination
}

/**
 * The recap of the lines kept: units, pickups, the loop through them (the farthest once a line
 * is left out) and daily total, counted again as lines are left out (COM-279). When they no longer gather the need, a warning says
 * what will be missing, in a live region so that unticking a line announces it, without
 * blocking: the person may well book less than first asked.
 */
export const CombinationRecap = ({ combination, effective }: Props) => {
  const { t, i18n } = useTranslation()
  const unit = stockUnit(t)
  const locale = i18n?.language ?? 'fr'
  const taken = takenQuantity(effective)
  const total =
    effective.totalDailyCents === 0
      ? t(`${STOCK_KEY}.line.free`)
      : dailyPrice(effective.totalDailyCents, { t, locale })
  const shortfall = combination.covered && effective.missing > 0
  // The loop the API measured; once lines are left out, only the farthest is known.
  const distance =
    effective.tourKm !== null
      ? loopLength(effective.tourKm, { t, locale })
      : effective.maxDistanceKm !== null
        ? t(`${STOCK_KEY}.recap.upTo`, {
            distance: formatKm(effective.maxDistanceKm, locale),
          })
        : null

  return (
    <>
      <HStack
        justify="space-between"
        align="center"
        flexWrap="wrap"
        gap={2}
        px={4}
        py={3}
        rounded="xl"
        bg="yellow.subtle"
        color="fg"
        aria-label={t(`${STOCK_KEY}.recap.label`)}
        role="group"
      >
        <Text textStyle="sm">
          <Text as="strong" fontWeight="bold">
            {`${taken} ${unit(taken)}`}
          </Text>
          {' · '}
          {t(`${STOCK_KEY}.pickups`, { count: effective.pickups })}
          {distance && (
            <>
              {' · '}
              {distance}
            </>
          )}
        </Text>
        <Text fontFamily="heading" fontWeight="bold" textStyle="lg">
          {total ?? t(`${STOCK_KEY}.recap.priceUnknown`)}
        </Text>
      </HStack>
      {/* Present before the warning, so that it is announced when it comes. */}
      <Box role="status" aria-live="polite" data-testid="stock-shortfall">
        {shortfall && (
          <HStack
            gap={2}
            px={4}
            py={3}
            rounded="xl"
            borderWidth="2px"
            borderColor="orange.emphasized"
            bg="orange.subtle"
            color="fg"
            fontWeight="bold"
            textStyle="sm"
          >
            <LuTriangleAlert aria-hidden />
            <Text as="span">
              {t(`${STOCK_KEY}.dialog.shortfall`, {
                count: effective.missing,
                unit: unit(effective.missing),
              })}
            </Text>
          </HStack>
        )}
      </Box>
    </>
  )
}
