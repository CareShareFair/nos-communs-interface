import { useMutation } from '@apollo/client/react'
import { Box, VStack } from '@chakra-ui/react'
import { base64ToFile } from '@utils/image'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { InsuranceCertificateForm } from '@/components/molecules/Form/AccountManagement/User/InsuranceCertificateForm'
import { InsuranceCertificateFormData } from '@/components/molecules/Form/Circles/CircleForm/types'
import { Button } from '@/components/ui/button'
import { UpdateUserDocument } from '@/graphql/api/generated'

type InsuranceCertificateFormBlockProps = {
  user?: {
    id: string
    insuranceCertificateDocument?: {
      validatedAt?: string | null
      expiresAt?: string | null
      contentUrl?: string | null
    } | null
  } | null
}

export const InsuranceCertificateFormBlock = ({
  user,
}: InsuranceCertificateFormBlockProps) => {
  const methods = useForm<InsuranceCertificateFormData>()
  const { t } = useTranslation()
  const [updateUser] = useMutation(UpdateUserDocument)

  const onSubmit = async (values: InsuranceCertificateFormData) => {
    const {
      insuranceCertificateDocument,
      insuranceExpiresAt,
      removeInsuranceCertificate,
      ...input
    } = values
    if (user) {
      updateUser({
        variables: {
          input: {
            id: user.id,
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
        if (r.data?.updateUser?.user) {
          toast.success(t('toasts:accountManagement.my.profile.update.success'))
        } else {
          toast.error(t('toasts:accountManagement.my.profile.update.error'))
        }
      })
    }
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={methods.handleSubmit(onSubmit)}>
          <VStack gap={5} alignItems="flex-start">
            <InsuranceCertificateForm user={user} />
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
