import {
  Badge,
  Box,
  Button,
  Card,
  HStack,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink, LuServer } from 'react-icons/lu'

import { BillingFrequency } from '@/graphql/api/generated'

import {
  describePaymentMethod,
  formatSubscriptionDate,
  getSubscriptionStatusColor,
} from './subscriptionFormat'

export type LicenceBillingCardProps = {
  subscription: {
    status?: string | null
    billingFrequency?: BillingFrequency | null
    nextBillingDate?: string | null
    nextAmountCents?: number | null
    nextAmountCurrency?: string | null
    paymentMethod?: string | null
    paymentMethodLabel?: string | null
    syncedAt?: string | null
  }
  /** Whether this instance hands its managers to a subscription portal. */
  portalAvailable: boolean
  onOpenPortal: () => void
  opening?: boolean
}

const formatAmount = (
  cents: number | null | undefined,
  currency: string | null | undefined,
  language: string
) =>
  cents == null
    ? null
    : new Intl.NumberFormat(language, {
        style: 'currency',
        currency: currency ?? 'EUR',
      }).format(cents / 100)

const formatDateTime = (value: string | null | undefined, language: string) => {
  if (!value) return null
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

/**
 * The payment side of the licence, as pushed by the billing service: status, next payment,
 * payment method, and the way to the portal where all of it is managed. A self-hosted instance
 * has no billing service: the card says the licence is set by hand, with no way to pay.
 */
export const LicenceBillingCard = ({
  subscription,
  portalAvailable,
  onOpenPortal,
  opening = false,
}: LicenceBillingCardProps) => {
  const { t, i18n } = useTranslation()
  const prefix = 'networks.edit.subscription.billing'
  const emptyValue = t('networks.edit.subscription.value.unavailable')
  const status = subscription.status?.toLowerCase()

  const nextAmount = formatAmount(
    subscription.nextAmountCents,
    subscription.nextAmountCurrency,
    i18n.language
  )
  const nextDate = formatSubscriptionDate(
    subscription.nextBillingDate,
    i18n.language,
    emptyValue
  )
  const syncedAt = formatDateTime(subscription.syncedAt, i18n.language)

  return (
    <Card.Root rounded="2xl" overflow="hidden">
      <Box
        h="1.5"
        bg={portalAvailable ? 'brand.solid' : 'fg.subtle'}
        flexShrink={0}
      />
      <Card.Body gap="5">
        <HStack justify="space-between" align="flex-start" wrap="wrap" gap="4">
          <Stack gap="1">
            <Text textStyle="lg" fontWeight="semibold">
              {t(`${prefix}.title`)}
            </Text>
            <HStack gap="2" wrap="wrap">
              <Badge colorPalette={getSubscriptionStatusColor(status)}>
                {t(`${prefix}.status.${status ?? 'unknown'}`, {
                  defaultValue: subscription.status ?? emptyValue,
                })}
              </Badge>
              {subscription.billingFrequency && (
                <Badge colorPalette="gray">
                  {t(
                    subscription.billingFrequency === BillingFrequency.Monthly
                      ? 'networks.edit.subscription.plan.frequency.monthly'
                      : 'networks.edit.subscription.plan.frequency.annual'
                  )}
                </Badge>
              )}
            </HStack>
          </Stack>
          {portalAvailable && (
            <Button
              colorPalette="brand"
              onClick={onOpenPortal}
              loading={opening}
            >
              {t('networks.edit.subscription.plan.ctaManage')}
              <LuExternalLink />
            </Button>
          )}
        </HStack>

        {portalAvailable ? (
          <SimpleGrid columns={{ base: 1, sm: 3 }} gap="4">
            <Stack gap="0.5">
              <Text fontSize="xs" color="fg.muted" textTransform="uppercase">
                {t(`${prefix}.nextBilling`)}
              </Text>
              <Text fontWeight="medium" fontVariantNumeric="tabular-nums">
                {subscription.nextBillingDate ? nextDate : emptyValue}
              </Text>
              {nextAmount && (
                <Text fontSize="sm" color="fg.muted">
                  {t(`${prefix}.amountInclTax`, { amount: nextAmount })}
                </Text>
              )}
            </Stack>
            <Stack gap="0.5">
              <Text fontSize="xs" color="fg.muted" textTransform="uppercase">
                {t(`${prefix}.paymentMethod`)}
              </Text>
              <Text fontWeight="medium">
                {describePaymentMethod(
                  t,
                  subscription.paymentMethod,
                  subscription.paymentMethodLabel
                ) ?? emptyValue}
              </Text>
            </Stack>
            <Stack gap="0.5">
              <Text fontSize="xs" color="fg.muted" textTransform="uppercase">
                {t(`${prefix}.syncedAt`)}
              </Text>
              <Text fontWeight="medium">
                {syncedAt ?? t(`${prefix}.neverSynced`)}
              </Text>
            </Stack>
          </SimpleGrid>
        ) : (
          <HStack
            align="flex-start"
            gap="3"
            p="4"
            rounded="lg"
            bg="bg.muted"
            color="fg.muted"
            fontSize="sm"
          >
            <Box pt="0.5" flexShrink={0}>
              <LuServer />
            </Box>
            <Text>{t(`${prefix}.selfHostNote`)}</Text>
          </HStack>
        )}
      </Card.Body>
    </Card.Root>
  )
}
