import 'react-phone-number-input/style.css'

import { useMutation } from '@apollo/client/react'
import { Box, Center, Spinner, Stack } from '@chakra-ui/react'
import React from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { useAuth } from '@/auth/useAuth'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  CreateMaterialDocument,
  CreateMaterialInput,
  CreateMaterialMutation,
  CreateMaterialMutationVariables,
} from '@/graphql/api/generated'
import { useContextualPath } from '@/hooks/useContextualPath'
import { useTracking } from '@/hooks/useTracking'
import { CREATION_PAR_DEFAUT } from '@/nosCommuns/listingType'
import { useNavigate } from '@/routing'

import { SubmitButton } from '../../../../atoms/Button'
import { H2, Heading } from '../../../../atoms/Heading'
import { InformationMaterialForm } from './InformationMaterialForm/InformationMaterialForm'
import { InformationFormValues, MaterialFormSteps } from './types'

export const NewMaterialForm = ({
  initialValues,
  circle,
  canChangeMainOwnership = true,
  categoryColumnSticky = true,
}: {
  initialValues?: Partial<CreateMaterialInput>
  canChangeMainOwnership?: boolean
  circle?: string
  /** Disable inside modals: the sticky offset is tuned for the page header */
  categoryColumnSticky?: boolean
}) => {
  const { mainOwnership: mainOwnershipDefined, ...restOfInitialValues } =
    initialValues ?? {}
  const { t } = useTranslation()
  const navigate = useNavigate()
  const auth = useAuth()
  const { captureEvent } = useTracking()
  const { generateContextualPath } = useContextualPath()

  const [createMaterial] = useMutation<
    CreateMaterialMutation,
    CreateMaterialMutationVariables
  >(CreateMaterialDocument)
  const onSubmit = (input: InformationFormValues) => {
    captureEvent('material_creation_started', {
      material_name: input.name,
      material_brand: input.brand,
      material_model: input.model,
      circle_id: circle,
    })

    createMaterial({
      variables: {
        input: {
          ...CREATION_PAR_DEFAUT,
          ...input,
          circle,
        },
      },
    })
      .then((r) => {
        if (r.data?.createMaterial?.material) {
          captureEvent('material_created', {
            material_id: r.data.createMaterial.material.id,
            material_slug: r.data.createMaterial.material.slug,
            material_name: r.data.createMaterial.material.name,
            material_brand: input.brand,
            material_model: input.model,
            circle_id: circle,
          })

          toast.success(t('toasts:pooling.new.success'))
          navigate(
            generateContextualPath('materialEditStep', {
              materialSlug: r.data.createMaterial.material.slug,
              step: MaterialFormSteps.Medias,
            })
          )
        }
      })
      .catch((error) => {
        captureEvent('material_creation_error', {
          material_name: input.name,
          material_brand: input.brand,
          material_model: input.model,
          circle_id: circle,
          error_message: error.message,
        })
        toast.error(t('toasts:pooling.new.error'))
      })
  }
  const currentUserIRI = `/users/${auth?.user?.slug}` as const
  const userOwnershipOrUndefined = auth?.user
    ? {
        value: currentUserIRI,
        label: auth.user.fullname,
      }
    : undefined
  const mainOwnershipValue: string =
    mainOwnershipDefined || userOwnershipOrUndefined?.value || ''

  // Map the (nullable) CreateMaterialInput onto the form's value shape, turning
  // GraphQL `null`s into `undefined` so they satisfy InformationFormValues.
  const defaultValues: InformationFormValues = {
    name: restOfInitialValues.name ?? '',
    description: restOfInitialValues.description ?? undefined,
    brand: restOfInitialValues.brand ?? undefined,
    model: restOfInitialValues.model ?? undefined,
    reference: restOfInitialValues.reference ?? undefined,
    instanceManagementEnabled:
      restOfInitialValues.instanceManagementEnabled ?? false,
    mainOwnership: mainOwnershipValue,
    ownerships:
      restOfInitialValues.ownerships?.filter(
        (ownership): ownership is string => ownership != null
      ) ?? undefined,
    categories:
      restOfInitialValues.categories?.filter(
        (category): category is string => category != null
      ) ?? [],
  }

  const methods = useForm<InformationFormValues>({
    defaultValues,
  })
  const {
    handleSubmit,
    formState: { isSubmitting },
  } = methods

  return (
    <Box pt={15}>
      <Box textAlign="center">
        <Heading as={'h1'} fontSize={'3xl'}>
          {t('pooling.new.title')}
        </Heading>
        <H2>{t('pooling.new.tellUsMore')}</H2>
      </Box>
      <Stack
        bg={useColorModeValue('white', 'gray.800')}
        rounded="3xl"
        p={{ base: 4, sm: 6, md: 8 }}
        my={{ base: 4, sm: 6, md: 8 }}
        w="100%"
      >
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <InformationMaterialForm
              canChangeMainOwnership={canChangeMainOwnership}
              categoryColumnSticky={categoryColumnSticky}
            />
            <Center mt={10}>
              <SubmitButton disabled={isSubmitting} loading={isSubmitting}>
                {t('global:save')}
                {(isSubmitting && <Spinner />) || <FaSave />}
              </SubmitButton>
            </Center>
          </form>
        </FormProvider>
      </Stack>
    </Box>
  )
}
