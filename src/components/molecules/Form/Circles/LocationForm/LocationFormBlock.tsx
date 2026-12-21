import { useMutation } from '@apollo/client/react'
import { Box, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { CircleLocationFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { Button } from '@/components/ui/button'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import { UpdateCircleDocument } from '@/graphql/api/generated'

import { CircleLocationForm } from './LocationForm'

export const LocationFormBlock = () => {
  const { t } = useTranslation()
  const { community, setCommunity } = useCircle()
  const methods = useForm<CircleLocationFormData>()
  const [showMap, setShowMap] = useState(false)
  const [updateCircle] = useMutation(UpdateCircleDocument)

  const onSubmit = async (values: CircleLocationFormData) => {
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
          setShowMap(false)
        }
      })
    }
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <VStack alignItems="flex-start">
          {(showMap && (
            <form
              onSubmit={methods.handleSubmit(onSubmit)}
              style={{ width: '100%' }}
            >
              <CircleLocationForm />
              <Button type="submit" mt={5}>
                <FaSave />
                {t('global:save')}
              </Button>
            </form>
          )) || (
            <>
              <Box fontWeight={'bold'}>{community?.address}</Box>
              <Button
                type={'button'}
                mt={2}
                variant="outline"
                onClick={() => setShowMap(true)}
              >
                {t('communities.form.location.change')}
              </Button>
            </>
          )}
        </VStack>
      </Box>
    </FormProvider>
  )
}
