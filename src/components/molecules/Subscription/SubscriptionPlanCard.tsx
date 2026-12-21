import {
  Badge,
  Box,
  Card,
  FormatNumber,
  HStack,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { ProgressBar, ProgressRoot } from '@/components/ui/progress'
import { BillingFrequency } from '@/graphql/api/generated'

import {
  formatPlanLabel,
  formatSubscriptionDate,
  getSubscriptionStatusColor,
} from './subscriptionFormat'

export type SubscriptionPlanCardProps = {
  subscription: {
    plan?: { name?: string | null; slug?: string | null } | null
    status?: string | null
    price?: number | null
    seats?: number | null
    billingFrequency?: BillingFrequency | null
    startDate?: string | null
    endDate?: string | null
  }
  /**
   * `licensed`: the licence is managed through a portal, brand-coloured. `selfHosted`: this
   * instance sets its own licences, greyed to say nothing here is for sale.
   */
  tone?: 'licensed' | 'selfHosted'
}

/** How far today sits in the billing period, as a 0–100 value, or null without both dates. */
const periodProgress = (start?: string | null, end?: string | null) => {
  if (!start || !end) return null
  const from = new Date(start).getTime()
  const to = new Date(end).getTime()
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) return null
  return Math.min(100, Math.max(0, ((Date.now() - from) / (to - from)) * 100))
}

/** Highlighted card summarizing the subscription plan, status, price and period. */
export const SubscriptionPlanCard = ({
  subscription,
  tone = 'licensed',
}: SubscriptionPlanCardProps) => {
  const { t, i18n } = useTranslation()
  const prefix = 'networks.edit.subscription.plan'
  const emptyValue = t('networks.edit.subscription.value.unavailable')
  const formatDate = (value?: string | null) =>
    formatSubscriptionDate(value, i18n.language, emptyValue)

  const annualPrice = subscription.price
  const seats = subscription.seats ?? 0
  const perSeatPrice =
    annualPrice != null && subscription.plan?.slug === 'network' && seats > 1
      ? new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency: 'EUR',
        }).format(annualPrice / seats)
      : null
  const progress = periodProgress(subscription.startDate, subscription.endDate)

  return (
    <Card.Root
      size="sm"
      width="full"
      height="full"
      borderRadius="lg"
      overflow="hidden"
    >
      <Box
        h="1.5"
        bg={tone === 'licensed' ? 'brand.solid' : 'fg.subtle'}
        flexShrink={0}
      />
      <Card.Body gap="5" justifyContent="space-between">
        <Stack gap="5">
          <HStack
            justify="space-between"
            align="flex-start"
            wrap="wrap"
            gap="4"
          >
            <Stack gap="2">
              <Text textStyle="lg" fontWeight="semibold">
                {formatPlanLabel(subscription.plan ?? undefined) ?? emptyValue}
              </Text>
              <HStack gap="2" wrap="wrap">
                <Badge
                  width="fit-content"
                  colorPalette={getSubscriptionStatusColor(subscription.status)}
                >
                  {subscription.status
                    ? t(
                        `networks.edit.subscription.billing.status.${subscription.status.toLowerCase()}`,
                        { defaultValue: subscription.status }
                      )
                    : emptyValue}
                </Badge>
                {subscription.billingFrequency && (
                  <Badge width="fit-content" colorPalette="gray">
                    {t(
                      subscription.billingFrequency === BillingFrequency.Monthly
                        ? `${prefix}.frequency.monthly`
                        : `${prefix}.frequency.annual`
                    )}
                  </Badge>
                )}
              </HStack>
            </Stack>

            {annualPrice != null && (
              <Stack gap="0.5" textAlign={{ base: 'start', sm: 'end' }}>
                <HStack
                  gap="1"
                  align="baseline"
                  justify={{ base: 'flex-start', sm: 'flex-end' }}
                >
                  <Text
                    textStyle="3xl"
                    fontWeight="bold"
                    letterSpacing="tight"
                    lineHeight="1"
                    fontVariantNumeric="tabular-nums"
                  >
                    <FormatNumber
                      value={annualPrice}
                      currency="EUR"
                      style="currency"
                    />
                  </Text>
                  <Text fontSize="sm" color="fg.muted">
                    {t(`${prefix}.perYear`)}
                  </Text>
                </HStack>
                {perSeatPrice && (
                  <Text fontSize="xs" color="fg.muted">
                    {t(`${prefix}.perSeat`, { amount: perSeatPrice })}
                  </Text>
                )}
              </Stack>
            )}
          </HStack>

          <Stack gap="2">
            {progress != null && (
              <ProgressRoot
                value={progress}
                colorPalette="brand"
                size="xs"
                shape="rounded"
              >
                <ProgressBar />
              </ProgressRoot>
            )}
            <HStack
              justify="space-between"
              wrap="wrap"
              fontSize="sm"
              color="fg.muted"
              fontVariantNumeric="tabular-nums"
            >
              <Text>
                {t(`${prefix}.periodFrom`, {
                  date: formatDate(subscription.startDate),
                })}
              </Text>
              <Text>
                {t(`${prefix}.periodUntil`, {
                  date: formatDate(subscription.endDate),
                })}
              </Text>
            </HStack>
          </Stack>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
