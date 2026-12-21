import { useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Card,
  Container,
  HStack,
  Input,
  Link,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { LuArrowLeft } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { describePaymentMethod } from '@/components/molecules/Subscription/subscriptionFormat'
import { Avatar } from '@/components/ui/avatar'
import { Field } from '@/components/ui/field'
import { FormSection } from '@/components/ui/form-section'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import {
  AdminNetworkSubscriptionDetailDocument,
  AdminNetworkSubscriptionDetailPlansDocument,
  AdminUpdateNetworkSubscriptionDocument,
} from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link as RouterLink, useParams } from '@/routing'

import { AdminLicenceCutoffCard } from './AdminLicenceCutoffCard'

type SubscriptionFormData = {
  price: number
  seats: number
  startDate: string
  endDate: string
  plan: string
}

const formatDateInputValue = (value?: string | null) => {
  if (!value) return ''
  return value.split('T')[0]
}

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
 * The licence of one network, as the application holds it. Plan, seats and period can be set
 * by hand here — the self-hosted way, or an override; where a billing service knows the
 * network, its next push wins. What it pushed last is shown read-only underneath.
 */
export const AdminNetworkSubscriptionDetailView = () => {
  const { t, i18n } = useTranslation()
  const { id } = useParams<{ id: string }>()

  const { data, loading, error } = useQuery(
    AdminNetworkSubscriptionDetailDocument,
    {
      variables: { id: id ?? '' },
      skip: !id,
    }
  )

  const { data: plansData } = useQuery(
    AdminNetworkSubscriptionDetailPlansDocument
  )

  const [updateNetworkSubscription, { loading: updateLoading }] = useMutation(
    AdminUpdateNetworkSubscriptionDocument
  )

  const subscription = data?.networkSubscription

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SubscriptionFormData>({
    defaultValues: {
      price: subscription?.price ?? 0,
      seats: subscription?.seats ?? 0,
      startDate: formatDateInputValue(subscription?.startDate),
      endDate: formatDateInputValue(subscription?.endDate),
      plan: subscription?.plan?.id ?? '',
    },
  })

  React.useEffect(() => {
    if (!subscription) return
    setValue('price', subscription.price ?? 0)
    setValue('seats', subscription.seats ?? 0)
    setValue('startDate', formatDateInputValue(subscription.startDate))
    setValue('endDate', formatDateInputValue(subscription.endDate))
    // plansData is a dependency so the native select re-applies the value
    // once its <option> list is actually rendered.
    setValue('plan', subscription.plan?.id ?? '')
  }, [subscription, plansData, setValue])

  const handleUpdate = async (formData: SubscriptionFormData) => {
    if (!subscription) return

    try {
      await updateNetworkSubscription({
        variables: {
          input: {
            id: subscription.id,
            price: formData.price,
            seats: formData.seats,
            startDate: formData.startDate,
            endDate: formData.endDate || null,
            ...(formData.plan ? { plan: formData.plan } : {}),
          },
        },
      })
      toast.success(t('toasts:admin.subscriptions.edit.success'))
    } catch (submitError) {
      console.error('Update failed:', submitError)
      toast.error(t('toasts:admin.subscriptions.edit.error'))
    }
  }

  if (loading) {
    return <FullScreenLoader />
  }

  if (error || !subscription) {
    return (
      <Container maxW="full" py="8">
        <Text textAlign="center" color="fg.muted" py="8">
          {t('global:error')}
        </Text>
      </Container>
    )
  }

  const nextAmount =
    subscription.nextAmountCents == null
      ? null
      : new Intl.NumberFormat(i18n.language, {
          style: 'currency',
          currency: subscription.nextAmountCurrency ?? 'EUR',
        }).format(subscription.nextAmountCents / 100)
  const syncedAt = formatDateTime(subscription.syncedAt, i18n.language)
  const unavailable = t('admin:subscriptions.sync.unavailable')

  return (
    <>
      <Meta
        title={`${t('admin:subscriptions.detail.title')} - ${subscription.id}`}
      />

      <AdminPageHeader
        title={t('admin:subscriptions.detail.title')}
        subtitle={
          subscription.network?.slug ? (
            <HStack gap="2">
              <Avatar
                size="2xs"
                src={subscription.network.squareIcon?.contentUrl || undefined}
                name={subscription.network.name || undefined}
              />
              <Link asChild color="blue.500">
                <RouterLink
                  to={generatePath(AdminRoutes.NetworkDetail, {
                    slug: subscription.network.slug,
                  })}
                >
                  {subscription.network.name || subscription.id}
                </RouterLink>
              </Link>
            </HStack>
          ) : (
            subscription.network?.name || subscription.id
          )
        }
        actions={
          <Button variant="outline" asChild>
            <RouterLink to={AdminRoutes.NetworkSubscriptions}>
              <LuArrowLeft />
              {t('admin:actions.back')}
            </RouterLink>
          </Button>
        }
      />

      <Container maxW="full" py="8">
        <Stack gap="8">
          <form onSubmit={handleSubmit(handleUpdate)}>
            <Card.Root>
              <Card.Body>
                <Stack gap="8">
                  <FormSection
                    title={t('admin:subscriptions.detail.information.title')}
                    description={t(
                      'admin:subscriptions.detail.information.description'
                    )}
                  >
                    <VStack gap={4} alignItems="flex-start" w="full">
                      <Field label={t('admin:subscriptions.fields.network')}>
                        <Input
                          value={subscription.network?.name || ''}
                          readOnly
                        />
                      </Field>
                      <Field label={t('admin:subscriptions.fields.status')}>
                        <Input value={subscription.status} readOnly />
                      </Field>
                      <Field
                        label={t('admin:subscriptions.fields.plan')}
                        invalid={!!errors.plan}
                        errorText={errors.plan?.message}
                      >
                        <NativeSelectRoot>
                          <NativeSelectField
                            {...register('plan', {
                              required: t('form.required').toString(),
                            })}
                          >
                            {(plansData?.plans ?? []).map((plan) => (
                              <option key={plan.id} value={plan.id}>
                                {plan.name || plan.slug}
                              </option>
                            ))}
                          </NativeSelectField>
                        </NativeSelectRoot>
                      </Field>
                    </VStack>
                  </FormSection>

                  <FormSection
                    title={t('admin:subscriptions.detail.pricing.title')}
                    description={t(
                      'admin:subscriptions.detail.pricing.description'
                    )}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} w="full">
                      <Field
                        label={t('admin:subscriptions.fields.price')}
                        invalid={!!errors.price}
                        errorText={errors.price?.message}
                      >
                        <Input
                          type="number"
                          step={0.01}
                          {...register('price', {
                            required: t('form.required').toString(),
                            valueAsNumber: true,
                            min: {
                              value: 0,
                              message: t(
                                'admin:subscriptions.validation.priceMin'
                              ),
                            },
                          })}
                        />
                      </Field>
                      <Field
                        label={t('admin:subscriptions.fields.seats')}
                        invalid={!!errors.seats}
                        errorText={errors.seats?.message}
                      >
                        <Input
                          type="number"
                          step={1}
                          {...register('seats', {
                            required: t('form.required').toString(),
                            valueAsNumber: true,
                            min: {
                              value: 0,
                              message: t(
                                'admin:subscriptions.validation.seatsMin'
                              ),
                            },
                          })}
                        />
                      </Field>
                    </SimpleGrid>
                  </FormSection>

                  <FormSection
                    title={t('admin:subscriptions.detail.dates.title')}
                    description={t(
                      'admin:subscriptions.detail.dates.description'
                    )}
                  >
                    <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} w="full">
                      <Field
                        label={t('admin:subscriptions.fields.startDate')}
                        invalid={!!errors.startDate}
                        errorText={errors.startDate?.message}
                      >
                        <Input
                          type="date"
                          {...register('startDate', {
                            required: t('form.required').toString(),
                          })}
                        />
                      </Field>
                      <Field
                        label={t('admin:subscriptions.fields.endDate')}
                        invalid={!!errors.endDate}
                        errorText={errors.endDate?.message}
                      >
                        <Input type="date" {...register('endDate')} />
                      </Field>
                    </SimpleGrid>
                  </FormSection>

                  <Box pt={4}>
                    <Button
                      type="submit"
                      colorPalette="brand"
                      size="lg"
                      loading={isSubmitting || updateLoading}
                      loadingText={t('global:saving')}
                    >
                      <FaSave />
                      {t('global:save')}
                    </Button>
                  </Box>
                </Stack>
              </Card.Body>
            </Card.Root>
          </form>

          <AdminLicenceCutoffCard subscription={subscription} />

          <Card.Root>
            <Card.Body>
              <FormSection
                title={t('admin:subscriptions.sync.title')}
                description={t(
                  subscription.portalAvailable
                    ? 'admin:subscriptions.sync.description'
                    : 'admin:subscriptions.sync.selfHosted'
                )}
              >
                <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} w="full">
                  <Field label={t('admin:subscriptions.sync.frequency')}>
                    <Input
                      value={subscription.billingFrequency ?? unavailable}
                      readOnly
                    />
                  </Field>
                  <Field label={t('admin:subscriptions.sync.nextBilling')}>
                    <Input
                      value={
                        subscription.nextBillingDate
                          ? `${formatDateInputValue(subscription.nextBillingDate)}${nextAmount ? ` · ${t('networks.edit.subscription.billing.amountInclTax', { amount: nextAmount })}` : ''}`
                          : unavailable
                      }
                      readOnly
                    />
                  </Field>
                  <Field label={t('admin:subscriptions.sync.paymentMethod')}>
                    <Input
                      value={
                        describePaymentMethod(
                          t,
                          subscription.paymentMethod,
                          subscription.paymentMethodLabel
                        ) ?? unavailable
                      }
                      readOnly
                    />
                  </Field>
                  <Field label={t('admin:subscriptions.sync.syncedAt')}>
                    <Input
                      value={syncedAt ?? t('admin:subscriptions.sync.never')}
                      readOnly
                    />
                  </Field>
                </SimpleGrid>
              </FormSection>
            </Card.Body>
          </Card.Root>
        </Stack>
      </Container>
    </>
  )
}
