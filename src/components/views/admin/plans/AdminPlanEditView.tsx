import { useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Card,
  Container,
  HStack,
  Input,
  SimpleGrid,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { parse } from 'graphql'
import React from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { LuArrowLeft } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { Meta } from '@/components/atoms/Meta/Meta'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { Checkbox } from '@/components/ui/checkbox'
import { Field } from '@/components/ui/field'
import { FormSection } from '@/components/ui/form-section'
import { AdminPlanDetailDocument } from '@/graphql/api/generated'
import { AdminRoutes } from '@/routes/_hooks/routes.enum'
import { Link as RouterLink, useParams } from '@/routing'

type PlanFormData = {
  priceInCents: number
}

type AdminUpdatePlanMutation = {
  updatePlan?: {
    plan?: {
      id: string
      name?: string | null
      slug: string
      priceInCents?: number | null
    } | null
  } | null
}

type AdminUpdatePlanMutationVariables = {
  input: {
    id: string
    priceInCents?: string
    features?: string[]
  }
}

const UPDATE_PLAN_MUTATION = parse(`
  mutation adminUpdatePlan($input: updatePlanInput!) {
    updatePlan(input: $input) {
      plan {
        id
        name
        slug
        priceInCents
      }
    }
  }
`)

export const AdminPlanEditView = () => {
  const { t } = useTranslation()
  const { id } = useParams<{ id: string }>()

  const { data, loading, error } = useQuery(AdminPlanDetailDocument, {
    variables: { id: id ?? '' },
    skip: !id,
  })

  const [updatePlan, { loading: updateLoading }] = useMutation<
    AdminUpdatePlanMutation,
    AdminUpdatePlanMutationVariables
  >(UPDATE_PLAN_MUTATION)

  const plan = data?.plan || null
  const availableFeatures = React.useMemo(
    () => (data?.features || []).filter(Boolean),
    [data?.features]
  )

  const [selectedFeatureIds, setSelectedFeatureIds] = React.useState<string[]>(
    []
  )

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PlanFormData>({
    defaultValues: {
      priceInCents: 0,
    },
  })

  React.useEffect(() => {
    if (plan) {
      const priceInCentsValue = Number.parseInt(plan.priceInCents ?? '0', 10)
      setValue(
        'priceInCents',
        Number.isNaN(priceInCentsValue) ? 0 : priceInCentsValue
      )
      setSelectedFeatureIds(
        (plan.features || []).filter(Boolean).map((feature) => feature.id)
      )
    }
  }, [plan, setValue])

  const handleFeatureToggle = (featureId: string, checked: boolean) => {
    setSelectedFeatureIds((prev) =>
      checked ? [...prev, featureId] : prev.filter((id) => id !== featureId)
    )
  }

  const onSubmit = async (formData: PlanFormData) => {
    if (!plan) return

    try {
      const priceInCentsValue = Number.isFinite(formData.priceInCents)
        ? String(formData.priceInCents)
        : '0'
      const result = await updatePlan({
        variables: {
          input: {
            id: plan.id,
            priceInCents: priceInCentsValue,
            features: selectedFeatureIds,
          },
        },
      })

      if (result.data?.updatePlan?.plan) {
        toast.success(t('toasts:admin.plans.edit.success'))
      }
    } catch (submitError) {
      console.error('Erreur lors de la mise à jour du plan:', submitError)
      toast.error(t('toasts:admin.plans.edit.error'))
    }
  }

  if (loading) {
    return <FullScreenLoader />
  }

  if (error || !plan) {
    return (
      <Container maxW="full" py="8">
        <Text textAlign="center" color="fg.muted" py="8">
          {t('global:error')}
        </Text>
      </Container>
    )
  }

  return (
    <>
      <Meta
        title={`${t('admin:actions.edit')} ${plan.name || plan.slug} - ${t(
          'admin:plans.title'
        )}`}
      />

      <AdminPageHeader
        title={`${t('admin:actions.edit')} ${plan.name || plan.slug}`}
        subtitle={t('admin:plans.edit.subtitle')}
        actions={
          <Button variant="outline" asChild>
            <RouterLink to={AdminRoutes.Plans}>
              <LuArrowLeft />
              {t('admin:actions.back')}
            </RouterLink>
          </Button>
        }
      />

      <Container maxW="full" py="8">
        <form onSubmit={handleSubmit(onSubmit)}>
          <Card.Root>
            <Card.Body>
              <Stack gap="8">
                <FormSection
                  title={t('admin:plans.edit.information.title')}
                  description={t('admin:plans.edit.information.description')}
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    <Field label={t('admin:plans.fields.name')}>
                      <Input value={plan.name || ''} readOnly />
                    </Field>
                    <Field label={t('admin:plans.fields.slug')}>
                      <Input value={plan.slug} readOnly />
                    </Field>
                  </VStack>
                </FormSection>

                <FormSection
                  title={t('admin:plans.edit.pricing.title')}
                  description={t('admin:plans.edit.pricing.description')}
                >
                  <VStack gap={4} alignItems="flex-start" w="full">
                    <Field
                      label={t('admin:plans.fields.priceInCents')}
                      invalid={!!errors.priceInCents}
                      errorText={errors.priceInCents?.message}
                    >
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        {...register('priceInCents', {
                          required: t('form.required').toString(),
                          valueAsNumber: true,
                          min: {
                            value: 0,
                            message: t('admin:plans.validation.priceMin'),
                          },
                        })}
                      />
                    </Field>
                  </VStack>
                </FormSection>

                <FormSection
                  title={t('admin:plans.edit.features.title')}
                  description={t('admin:plans.edit.features.description')}
                >
                  <Stack gap="4" w="full">
                    {availableFeatures.length > 0 ? (
                      <SimpleGrid columns={{ base: 1, md: 2 }} gap={4} w="full">
                        {availableFeatures.map((feature) => {
                          const isChecked = selectedFeatureIds.includes(
                            feature.id
                          )
                          return (
                            <Field
                              key={feature.id}
                              label={
                                feature.name ||
                                t('admin:plans.features.unnamed')
                              }
                              helperText={
                                feature.description ||
                                t('admin:plans.features.noDescription')
                              }
                            >
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={(details) =>
                                  handleFeatureToggle(
                                    feature.id,
                                    !!details.checked
                                  )
                                }
                              >
                                {t('admin:plans.features.enable')}
                              </Checkbox>
                            </Field>
                          )
                        })}
                      </SimpleGrid>
                    ) : (
                      <Text fontSize="sm" color="fg.muted">
                        {t('admin:plans.features.empty')}
                      </Text>
                    )}
                  </Stack>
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
      </Container>
    </>
  )
}
