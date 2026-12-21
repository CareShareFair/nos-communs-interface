import { Box } from '@chakra-ui/react'
import { TFunction } from 'i18next'
import React, { ReactNode } from 'react'

import { PriceText__UserFragment } from '@/graphql/api/generated'

import { moneyFormat } from './money'
import { randomTrans } from './random'

/**
 * Format a price in euros for display
 * @param priceInEuros - The price in euros (NOT cents)
 */
export const priceText = (
  priceInEuros: number,
  user: PriceText__UserFragment | null,
  t: TFunction,
  funnyZero?: boolean
): ReactNode => {
  if (priceInEuros === 0 && funnyZero) {
    return (
      <Box>
        {randomTrans(t, 'pooling.show.pricing.free', 9, {
          currencySymbol: user?.settings?.currencySymbol ?? '€',
        })}
      </Box>
    )
  }

  return (
    <Box>
      {t('pooling.show.pricing.price', {
        amount: moneyFormat(
          priceInEuros ?? 0,
          user?.settings?.language ?? 'fr'
        ),
        currencySymbol: user?.settings?.currencySymbol,
      })}
    </Box>
  )
}

/**
 * Format a price in euros for display (lite version, returns string)
 * @param priceInEuros - The price in euros (NOT cents)
 */
export const litePriceText = (
  priceInEuros: number,
  user: PriceText__UserFragment | null,
  t: TFunction
): string =>
  priceInEuros === 0
    ? t('pooling.show.pricing.free.10', {
        currencySymbol: user?.settings?.currencySymbol ?? '€',
      })
    : t('pooling.show.pricing.price', {
        amount: moneyFormat(
          priceInEuros ?? 0,
          user?.settings?.language ?? 'fr'
        ),
        currencySymbol: user?.settings?.currencySymbol,
      })
