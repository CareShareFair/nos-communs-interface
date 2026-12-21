import { CombinedGraphQLErrors } from '@apollo/client/errors'
import { useMutation } from '@apollo/client/react'
import {
  Badge,
  Button,
  Card,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { FormSection } from '@/components/ui/form-section'
import {
  type AdminNetworkSubscriptionDetail__SubscriptionFragment,
  AdminSetLicenceCutoffDocument,
  LicenceExpiryState,
} from '@/graphql/api/generated'
import { formatLicenceDate } from '@/licensing/licenceExpiry'

type Props = {
  subscription: AdminNetworkSubscriptionDetail__SubscriptionFragment
}

const STATE_COLORS: Record<LicenceExpiryState, string> = {
  [LicenceExpiryState.Current]: 'green',
  [LicenceExpiryState.Grace]: 'orange',
  [LicenceExpiryState.CutOff]: 'red',
}

/** Errors the API refuses a cut-off date with, each with its own message. */
const CUTOFF_ERRORS = ['licence_not_lapsed', 'licence_cutoff_date_invalid']

/**
 * The expiry timeline of a lapsed licence, and the administrator's hand on it: any cut-off
 * date (a past one cuts off at once, a later one reopens the grace period), optionally giving
 * the managers their two postponements back. The managers are e-mailed the new date.
 */
export const AdminLicenceCutoffCard = ({ subscription }: Props) => {
  const { t, i18n } = useTranslation()
  const [cutoffDate, setCutoffDate] = React.useState(
    subscription.cutoffAt?.split('T')[0] ?? ''
  )
  const [resetPostponements, setResetPostponements] = React.useState(false)
  const [setCutoff, { loading }] = useMutation(AdminSetLicenceCutoffDocument)

  const prefix = 'admin:subscriptions.expiry'
  const unavailable = t('admin:subscriptions.sync.unavailable')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!cutoffDate) return
    try {
      await setCutoff({
        variables: {
          id: subscription.id,
          cutoffDate,
          resetPostponements,
        },
      })
      setResetPostponements(false)
      toast.success(t('toasts:admin.subscriptions.cutoff.success'))
    } catch (error) {
      const code = CombinedGraphQLErrors.is(error)
        ? error.errors[0]?.message
        : undefined
      toast.error(
        t(
          `toasts:admin.subscriptions.cutoff.${code && CUTOFF_ERRORS.includes(code) ? code : 'error'}`
        )
      )
    }
  }

  return (
    <Card.Root>
      <Card.Body>
        <FormSection
          title={t(`${prefix}.title`)}
          description={t(`${prefix}.description`)}
        >
          <Stack gap="5" w="full">
            <HStack gap="2">
              <Text fontSize="sm" color="fg.muted">
                {t(`${prefix}.state.label`)}
              </Text>
              <Badge colorPalette={STATE_COLORS[subscription.expiryState]}>
                {t(`${prefix}.state.${subscription.expiryState}`)}
              </Badge>
            </HStack>
            <SimpleGrid columns={{ base: 1, md: 3 }} gap="4" w="full">
              <Field label={t(`${prefix}.graceStartedAt`)}>
                <Input
                  readOnly
                  value={
                    formatLicenceDate(
                      subscription.graceStartedAt,
                      i18n.language
                    ) || unavailable
                  }
                />
              </Field>
              <Field label={t(`${prefix}.cutoffAt`)}>
                <Input
                  readOnly
                  value={
                    formatLicenceDate(subscription.cutoffAt, i18n.language) ||
                    unavailable
                  }
                />
              </Field>
              <Field label={t(`${prefix}.postponements`)}>
                <Input
                  readOnly
                  value={t(`${prefix}.postponementsValue`, {
                    used: subscription.cutoffPostponements ?? 0,
                    left: subscription.postponementsLeft,
                  })}
                />
              </Field>
            </SimpleGrid>
            {subscription.exemptFromExpiry && (
              <Text fontSize="sm" color="fg.warning">
                {t(`${prefix}.exempt`, {
                  endDate:
                    formatLicenceDate(
                      subscription.expiryExemptPeriodEnd,
                      i18n.language
                    ) || unavailable,
                })}
              </Text>
            )}
            {subscription.cutoffOverriddenBy && (
              <Text fontSize="sm" color="fg.muted">
                {t(`${prefix}.overriddenBy`, {
                  by: subscription.cutoffOverriddenBy,
                })}
              </Text>
            )}
            <form onSubmit={(event) => void handleSubmit(event)}>
              <Stack gap="3" align="flex-start">
                <Field
                  label={t(`${prefix}.newCutoff`)}
                  helperText={t(`${prefix}.newCutoffHelp`)}
                  maxW="xs"
                >
                  <Input
                    type="date"
                    value={cutoffDate}
                    onChange={(event) => setCutoffDate(event.target.value)}
                  />
                </Field>
                <Checkbox
                  checked={resetPostponements}
                  onCheckedChange={(details) =>
                    setResetPostponements(details.checked === true)
                  }
                >
                  {t(`${prefix}.resetPostponements`)}
                </Checkbox>
                <Button
                  type="submit"
                  colorPalette="brand"
                  loading={loading}
                  disabled={!cutoffDate}
                >
                  {t(`${prefix}.submit`)}
                </Button>
              </Stack>
            </form>
          </Stack>
        </FormSection>
      </Card.Body>
    </Card.Root>
  )
}
