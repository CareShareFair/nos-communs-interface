/*
 * Nos Communs (13 décembre 2026), chantier 6 du lot 1 : étiquette « Don » ou « Vente · 12 € »
 * d'un objet donné ou vendu ; rien pour un prêt (« Partage »).
 */
import { Badge, type BadgeProps } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuGift, LuTag } from 'react-icons/lu'

import { asListingType, formatIndicativePrice } from './listingType'

export const ListingBadge = ({
  listingType,
  indicativePriceInCents,
  ...badgeProps
}: {
  listingType?: string | null
  indicativePriceInCents?: number | null
} & BadgeProps) => {
  const { t, i18n } = useTranslation()
  const type = asListingType(listingType)
  if (type === 'share') return null
  const price =
    type === 'sale'
      ? formatIndicativePrice(indicativePriceInCents, i18n.language)
      : null

  return (
    <Badge
      colorPalette={type === 'gift' ? 'green' : 'purple'}
      variant="solid"
      borderRadius="full"
      px={3}
      py={1}
      {...badgeProps}
    >
      {type === 'gift' ? <LuGift /> : <LuTag />}
      {t(`pooling.listingType.${type}`)}
      {price ? ` · ${price}` : ''}
    </Badge>
  )
}
