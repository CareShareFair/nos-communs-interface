import { useMutation } from '@apollo/client/react'
import { Box } from '@chakra-ui/react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { CircleInformationFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { InformationForm } from '@/components/molecules/Form/Circles/InformationForm/InformationForm'
import { Button } from '@/components/ui/button'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import { UpdateCircleDocument } from '@/graphql/api/generated'
import { CommunitiesRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate } from '@/routing'

export const InformationFormBlock = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { community, setCommunity } = useCircle()
  const methods = useForm<CircleInformationFormData>({
    defaultValues: {
      name: community?.name,
      description: community?.description,
      website: community?.website,
      indexable: community?.indexable,
    },
  })
  const [updateCircle] = useMutation(UpdateCircleDocument)
  const onSubmit = async (values: CircleInformationFormData) => {
    if (community) {
      updateCircle({
        variables: {
          input: {
            id: community.id,
            ...values,
          },
        },
      }).then((r) => {
        if (r.data?.updateCircle?.circle?.slug) {
          toast.success(t('toasts:pooling.edit.success'))
          setCommunity(r.data?.updateCircle?.circle)
          if (r.data?.updateCircle?.circle?.slug !== community.slug) {
            navigate(
              generatePath(CommunitiesRoutes.Edit, {
                slug: r.data.updateCircle.circle.slug,
              })
            )
          }
        }
      })
    }
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <InformationForm />
          <Button type="submit" colorPalette="brand">
            <FaSave />
            {t('global:save')}
          </Button>
        </form>
      </Box>
    </FormProvider>
  )
}
