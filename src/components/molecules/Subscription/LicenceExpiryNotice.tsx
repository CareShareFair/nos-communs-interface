import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation } from '@apollo/client/react'
import { Alert, Button, HStack, Stack } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { LuCalendarClock, LuExternalLink, LuMail } from 'react-icons/lu'
import { toast } from 'react-toastify'

import {
  type LicenceExpiryNotice__SubscriptionFragment,
  PostponeLicenceCutoffDocument,
} from '@/graphql/api/generated'
import { useSubscriptionPortalFeature } from '@/hooks/featureFlags'
import {
  formatLicenceDate,
  licenceExpiryNotice,
} from '@/licensing/licenceExpiry'
import { openLicensingPortal } from '@/licensing/openLicensingPortal'
import { StaticPagesRoutes } from '@/routes/_hooks/routes.enum'
import { Link } from '@/routing'

type Props = {
  networkIri: string
  subscription: LicenceExpiryNotice__SubscriptionFragment
}

/** Errors the API refuses a postponement with, each with its own message. */
const POSTPONE_ERRORS = ['licence_not_in_grace', 'licence_no_postponement_left']

/**
 * What a network's managers are told once its licence has ended unpaid: during the grace
 * period, the date paid features and sharing between communities stop, with a way to pay and
 * a way to ask for 15 more days; after the cut-off, what is suspended and how to bring it back.
 * Nothing when the licence runs.
 */
export const LicenceExpiryNotice = ({ networkIri, subscription }: Props) => {
  const { t, i18n } = useTranslation()
  const paymentsEnabled = useSubscriptionPortalFeature()
  const [opening, setOpening] = React.useState(false)
  const [postpone, { loading: postponing }] = useMutation(
    PostponeLicenceCutoffDocument
  )

  const notice = licenceExpiryNotice(subscription, paymentsEnabled)
  if (notice.kind === 'none') return null

  const prefix = 'networks.edit.subscription.expiry'
  const dates = {
    endDate: formatLicenceDate(notice.endDate, i18n.language),
    cutoffDate: formatLicenceDate(notice.cutoffAt, i18n.language),
  }

  const handlePay = async () => {
    setOpening(true)
    const handoff = await openLicensingPortal(networkIri)
    // On success the browser is leaving: the button stays busy until the portal shows.
    if (!handoff.ok) {
      toast.error(t(`toasts:networks.subscription.portal.${handoff.reason}`))
      setOpening(false)
    }
  }

  const handlePostpone = async () => {
    try {
      const { data } = await postpone({ variables: { id: subscription.id } })
      const cutoffAt =
        data?.postponeLicenceCutoffNetworkSubscription?.networkSubscription
          ?.cutoffAt
      toast.success(
        t('toasts:networks.subscription.expiry.postponed', {
          cutoffDate: formatLicenceDate(cutoffAt, i18n.language),
        })
      )
    } catch (error) {
      const code = CombinedGraphQLErrors.is(error)
        ? error.errors[0]?.message
        : undefined
      toast.error(
        t(
          `toasts:networks.subscription.expiry.${code && POSTPONE_ERRORS.includes(code) ? code : 'error'}`
        )
      )
    }
  }

  const payButton =
    notice.payment === 'portal' ? (
      <Button
        size="sm"
        colorPalette="brand"
        loading={opening}
        onClick={() => void handlePay()}
      >
        {t(`${prefix}.pay`)}
        <LuExternalLink />
      </Button>
    ) : (
      <Button size="sm" colorPalette="brand" asChild>
        <Link to={StaticPagesRoutes.Contact}>
          <LuMail />
          {t(`${prefix}.contact`)}
        </Link>
      </Button>
    )

  if (notice.kind === 'grace') {
    return (
      <Alert.Root status="warning" variant="subtle" rounded="xl">
        <Alert.Indicator />
        <Alert.Content flex="1">
          <Stack gap="3">
            <Stack gap="1">
              <Alert.Title>{t(`${prefix}.grace.title`, dates)}</Alert.Title>
              <Alert.Description>
                {t(`${prefix}.grace.description`, dates)}
              </Alert.Description>
            </Stack>
            <HStack gap="2" wrap="wrap">
              {payButton}
              {notice.postponementsLeft > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  loading={postponing}
                  onClick={() => void handlePostpone()}
                >
                  <LuCalendarClock />
                  {t(`${prefix}.grace.postpone`, {
                    count: notice.postponementsLeft,
                  })}
                </Button>
              )}
            </HStack>
          </Stack>
        </Alert.Content>
      </Alert.Root>
    )
  }

  return (
    <Alert.Root status="error" variant="subtle" rounded="xl">
      <Alert.Indicator />
      <Alert.Content flex="1">
        <Stack gap="3">
          <Stack gap="1">
            <Alert.Title>{t(`${prefix}.cutOff.title`, dates)}</Alert.Title>
            <Alert.Description>
              {t(`${prefix}.cutOff.description`, dates)}
            </Alert.Description>
            <Alert.Description>
              {t(`${prefix}.cutOff.restore`)}
            </Alert.Description>
          </Stack>
          <HStack gap="2" wrap="wrap">
            {payButton}
          </HStack>
        </Stack>
      </Alert.Content>
    </Alert.Root>
  )
}
