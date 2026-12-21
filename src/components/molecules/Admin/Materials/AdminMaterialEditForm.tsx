import { NetworkStatus } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import {
  Button,
  Card,
  Container,
  Field,
  HStack,
  Stack,
  Switch,
  Text,
} from '@chakra-ui/react'
import { Controller, FormProvider } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { LuArrowLeft, LuEye } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { useAssistantPageContext } from '@/components/admin/assistant/assistantPageContext'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { AdminPageHeader } from '@/components/molecules/Admin/Header'
import { MaterialSaveImpactDialog } from '@/components/molecules/Form/Pooling/Material/MaterialSaveImpactDialog'
import { PoolingMaterialEditSections } from '@/components/molecules/Form/Pooling/Material/PoolingMaterialEditSections'
import {
  PoolingMaterialEditSource,
  usePoolingMaterialEditForm,
} from '@/components/molecules/Form/Pooling/Material/usePoolingMaterialEditForm'
import { FormSection } from '@/components/ui/form-section'
import { AdminMaterialDetailDocument } from '@/graphql/api/generated'
import { AdminRoutes, PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link, useNavigate } from '@/routing'

interface AdminMaterialEditFormProps {
  materialId: string
}

export const AdminMaterialEditForm = ({
  materialId,
}: AdminMaterialEditFormProps) => {
  const { t } = useTranslation()
  const { data, error, networkStatus } = useQuery(AdminMaterialDetailDocument, {
    variables: { id: materialId },
    skip: !materialId,
    notifyOnNetworkStatusChange: true,
  })

  const material = data?.material
  useAssistantPageContext({
    kind: 'material',
    id: material?.uuid,
    label: material?.name,
  })

  const awaitingFirstMaterial =
    !material &&
    (networkStatus === NetworkStatus.loading ||
      networkStatus === NetworkStatus.setVariables)

  if (awaitingFirstMaterial) {
    return <FullScreenLoader />
  }

  if (error || !material) {
    return (
      <Container maxW="full" py="8">
        <Text textAlign="center" color="fg.muted">
          {t('global:error')}
        </Text>
      </Container>
    )
  }

  return (
    <AdminMaterialEditFormContent
      material={material as PoolingMaterialEditSource}
    />
  )
}

function AdminMaterialEditFormContent({
  material,
}: {
  material: PoolingMaterialEditSource
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const includeFeatured = Boolean(material.template)

  const {
    methods,
    handleSubmit,
    onSubmit,
    control,
    registerMaterialOptionsActivesFlush,
    registerMaterialOptionsDeactivatedOptionIdsGetter,
    saveImpactDialog,
    formState: { isSubmitting },
  } = usePoolingMaterialEditForm(material, {
    includeFeaturedTemplateField: includeFeatured,
    onUpdateSuccess: ({ clearSessionDraftKeys }) => {
      clearSessionDraftKeys()
      toast.success(t('toasts:admin.materials.edit.success'))
      navigate(AdminRoutes.Materials)
    },
  })

  const submitWithAdminToast = async (
    values: Parameters<typeof onSubmit>[0]
  ) => {
    try {
      await onSubmit(values)
    } catch {
      toast.error(t('toasts:admin.materials.edit.error'))
    }
  }

  return (
    <>
      <MaterialSaveImpactDialog dialog={saveImpactDialog} />

      <AdminPageHeader
        title={`${t('admin:actions.edit')} ${material.name}`}
        subtitle={
          material.description || t('admin:materials.edit.basicInfoDesc')
        }
        badge={{
          text: material.published
            ? t('admin:materials.table.published')
            : t('admin:materials.table.draft'),
          colorPalette: material.published ? 'green' : 'gray',
        }}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to={AdminRoutes.Materials}>
                <LuArrowLeft />
                {t('admin:actions.back')}
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link
                to={generatePath(PoolingRoutes.Show, {
                  slug: material.slug,
                })}
              >
                <LuEye />
                {t('admin:actions.view')}
              </Link>
            </Button>
          </>
        }
      />

      <Container maxW="full" py="8">
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(submitWithAdminToast)}>
            <Card.Root>
              <Card.Body>
                <Stack gap={10}>
                  {includeFeatured ? (
                    <FormSection
                      title={t('admin:materials.edit.featuredTemplate')}
                      description={t(
                        'admin:materials.edit.featuredTemplateHelper'
                      )}
                      emphasisColor="brand.fg"
                    >
                      <Controller
                        name="featuredTemplate"
                        control={control}
                        render={({
                          field: { value, onChange, onBlur, ref },
                        }) => (
                          <Field.Root>
                            <HStack
                              justify="flex-end"
                              align="center"
                              gap={3}
                              w="full"
                            >
                              <Switch.Root
                                checked={value ?? false}
                                onCheckedChange={(e) => onChange(e.checked)}
                                colorPalette="brand"
                              >
                                <Switch.HiddenInput ref={ref} onBlur={onBlur} />
                                <Switch.Control>
                                  <Switch.Thumb />
                                </Switch.Control>
                              </Switch.Root>
                            </HStack>
                          </Field.Root>
                        )}
                      />
                    </FormSection>
                  ) : null}

                  <PoolingMaterialEditSections
                    layout="single-page"
                    material={material}
                    registerMaterialOptionsActivesFlush={
                      registerMaterialOptionsActivesFlush
                    }
                    registerMaterialOptionsDeactivatedOptionIdsGetter={
                      registerMaterialOptionsDeactivatedOptionIdsGetter
                    }
                    isSubmitting={isSubmitting}
                  />

                  <Button
                    type="submit"
                    colorPalette="brand"
                    size="lg"
                    loading={isSubmitting}
                    loadingText={t('global:saving')}
                  >
                    <FaSave />
                    {t('global:save')}
                  </Button>
                </Stack>
              </Card.Body>
            </Card.Root>
          </form>
        </FormProvider>
      </Container>
    </>
  )
}
