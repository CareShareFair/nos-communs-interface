import { useMutation } from '@apollo/client/react'
import { Box, VStack } from '@chakra-ui/react'
import { base64ToFile } from '@utils/image'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { InsuranceCertificateFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { InsuranceCertificateForm } from '@/components/molecules/Form/Circles/InsuranceForm/InsuranceCertificateForm'
import { Button } from '@/components/ui/button'
import { useCircle } from '@/contexts/Circles/CommunityContext'
import { UpdateCircleDocument } from '@/graphql/api/generated'

export const InsuranceCertificateFormBlock = () => {
  const methods = useForm<InsuranceCertificateFormData>()
  const { t } = useTranslation()
  const { community, setCommunity } = useCircle()
  const [updateCircle] = useMutation(UpdateCircleDocument)

  const onSubmit = async (values: InsuranceCertificateFormData) => {
    const {
      insuranceCertificateDocument,
      insuranceExpiresAt,
      removeInsuranceCertificate,
      ...input
    } = values
    if (community) {
      updateCircle({
        variables: {
          input: {
            id: community.id,
            insuranceCertificateDocumentFile: insuranceCertificateDocument
              ? base64ToFile(insuranceCertificateDocument)
              : undefined,
            insuranceExpiresAt: insuranceExpiresAt || undefined,
            removeInsuranceCertificateDocument:
              removeInsuranceCertificate || undefined,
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
            <InsuranceCertificateForm />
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
