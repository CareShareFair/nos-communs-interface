import { Text, VStack } from '@chakra-ui/react'
import { moneyFormat } from '@utils/money'
import React, { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilePen, LuX } from 'react-icons/lu'

import { Alert } from '@/components/ui/alert'

import { counterProposalLinesList } from './bookingHeaderUtils'

type BookingShowStateBannerProps = {
  status: string
  canceledByName?: string | null
  canceledAt?: string | null
  canceledReason?: string | null
  /** The booking's variant lines, listed on a counter-proposal (COM-247). */
  variantLines?: { label: string; quantity: number }[]
  /** The back refuses the borrower's accept: a line exceeds what is free. */
  acceptBlocked?: boolean
  locale?: string
  /** Nos Communs : prix total proposé, affiché dans le bandeau de contre-proposition. */
  totalPriceInEuros?: number
}

/**
 * The owner's adjustment, as the borrower reads it. Previous per-line
 * quantities are not snapshotted, so it lists the proposal without a diff;
 * a price-only proposal (no lines) keeps the generic title.
 */
const CounterProposalBanner = ({
  variantLines = [],
  acceptBlocked = false,
  locale,
  totalPriceInEuros,
}: Pick<
  BookingShowStateBannerProps,
  'variantLines' | 'acceptBlocked' | 'locale' | 'totalPriceInEuros'
>) => {
  const { t, i18n } = useTranslation()
  const list = counterProposalLinesList(variantLines, locale ?? i18n.language)

  return (
    <Alert
      status="warning"
      mt={5}
      borderRadius="lg"
      icon={<LuFilePen />}
      title={t('pooling.booking.show.header.counterProposalBanner.title')}
    >
      <VStack align="stretch" gap={1}>
        {/* Prêt payant seulement : pas de « 0,00 € » pour un don, une vente ou un prêt gratuit. */}
        {totalPriceInEuros !== undefined && totalPriceInEuros > 0 && (
          <Text fontWeight="semibold">
            {t('nosCommuns.contreProposition.prix', {
              prix: moneyFormat(totalPriceInEuros, locale ?? i18n.language),
            })}
          </Text>
        )}
        {list && (
          <Text>
            {t('pooling.booking.show.header.counterProposalBanner.lines', {
              list,
            })}
          </Text>
        )}
        <Text fontWeight={acceptBlocked ? 'semibold' : undefined}>
          {acceptBlocked
            ? t('pooling.booking.variants.conflict.acceptBlockedBorrower')
            : t('pooling.booking.show.header.counterProposalBanner.hint')}
        </Text>
      </VStack>
    </Alert>
  )
}

const BookingShowStateBannerBase = ({
  status,
  canceledByName,
  canceledAt,
  canceledReason,
  variantLines,
  acceptBlocked,
  locale,
  totalPriceInEuros,
}: BookingShowStateBannerProps) => {
  const { t } = useTranslation()

  if (status === 'counter_proposal') {
    return (
      <CounterProposalBanner
        variantLines={variantLines}
        acceptBlocked={acceptBlocked}
        locale={locale}
        totalPriceInEuros={totalPriceInEuros}
      />
    )
  }

  if (status !== 'canceled' && status !== 'rejected') return null

  const description = [
    canceledByName ? t('global:by') + ' ' + canceledByName : null,
    canceledAt,
    canceledReason ? `« ${canceledReason} »` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Alert
      status="error"
      mt={5}
      borderRadius="lg"
      icon={<LuX />}
      title={t('pooling.booking.show.header.canceledBanner.title')}
    >
      {description || t('pooling.booking.show.header.canceledBanner.text')}
    </Alert>
  )
}

export const BookingShowStateBanner = memo(BookingShowStateBannerBase)
