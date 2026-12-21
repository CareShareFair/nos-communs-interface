import { useMutation } from '@apollo/client/react'
import { Box, VStack } from '@chakra-ui/react'
import { base64ToFile } from '@utils/image'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { CircleMediaFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { CircleMediaForm } from '@/components/molecules/Form/Circles/MediaForm/CircleMediaForm'
import { Button } from '@/components/ui/button'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import { UpdateCircleDocument } from '@/graphql/api/generated'

export const MediaFormBlock = () => {
  const methods = useForm<CircleMediaFormData>()
  const { t } = useTranslation()
  const { community, setCommunity } = useCircle()
  const [updateCircle] = useMutation(UpdateCircleDocument)

  const onSubmit = async (values: CircleMediaFormData) => {
    const { logo, cover, ...input } = values
    if (community) {
      updateCircle({
        variables: {
          input: {
            id: community.id,
            logo: logo ? base64ToFile(logo) : undefined,
            cover: cover ? base64ToFile(cover) : undefined,
            ...input,
          },
        },
      }).then((r) => {
        if (r.data?.updateCircle?.circle?.slug) {
          toast.success(t('toasts:pooling.edit.success'))
          setCommunity(r.data?.updateCircle?.circle)
        }
      })
    }
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <VStack gap={5} alignItems="flex-start">
            <CircleMediaForm />
            <Button type="submit" colorPalette="brand">
              <FaSave />
              {t('global:save')}
            </Button>
          </VStack>
        </form>
      </Box>
    </FormProvider>
  )
}
