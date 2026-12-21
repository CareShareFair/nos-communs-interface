import { useMutation } from '@apollo/client/react'
import { Field, Input, Textarea, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaPlus } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import { Button } from '@/components/ui/button'
import {
  DialogBackdrop,
  DialogBody,
  DialogCloseTrigger,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
} from '@/components/ui/dialog'
import {
  CreateNetworkDocument,
  GetUserNetworksDocument,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'
import { Base64File, base64ToFile, fileToBase64 } from '@/utils/image'

type CreateNetworkFormData = {
  name: string
  description?: string
  logo?: Base64File
}

type CreateNetworkModalProps = {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
}

export const CreateNetworkModal = ({
  isOpen,
  onClose,
  onSuccess,
}: CreateNetworkModalProps) => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const [createNetwork, { loading }] = useMutation(CreateNetworkDocument)
  const [logoPreview, setLogoPreview] = useState<string | false>(false)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)

  const methods = useForm<CreateNetworkFormData>({
    defaultValues: {
      name: '',
      description: '',
      logo: undefined,
    },
  })

  const { handleSubmit, reset, watch } = methods
  const logo = watch('logo')

  const handleLogoChange = (file: File, closeModal: () => void) => {
    setIsImageModalOpen(false)
    fileToBase64(file).then((base64File) => {
      methods.setValue('logo', base64File)
      setLogoPreview(base64File.base64)
      closeModal()
    })
  }

  const handleLogoDelete = () => {
    methods.setValue('logo', undefined)
    setLogoPreview(false)
  }

  const onSubmit = async (data: CreateNetworkFormData) => {
    const { logo, ...input } = data

    // Same funnel events as the wizard, from the admin screen. `network_created` itself is
    // sent by the API, whichever screen created the network.
    captureEvent('network_creation_submitted', {
      source: 'admin',
      has_logo: !!logo,
    })

    try {
      const result = await createNetwork({
        variables: {
          input: {
            name: input.name,
            description: input.description || undefined,
            logo: logo ? base64ToFile(logo) : undefined,
          },
        },
      })

      if (result.data?.createNetwork?.network) {
        captureEvent('network_creation_completed', {
          source: 'admin',
          has_logo: !!logo,
        })

        toast.success(t('toasts:networks.create.success'))
        reset()
        setLogoPreview(false)
        onClose()
        // Call onSuccess after closing to trigger refetch in parent
        onSuccess?.()
      }
    } catch (error) {
      captureEvent('network_creation_failed', {
        source: 'admin',
        stage: 'create',
        reason: error instanceof Error ? error.name : 'unknown',
        has_logo: !!logo,
      })

      toast.error(t('toasts:networks.create.error'))
    }
  }

  const handleClose = () => {
    reset()
    setLogoPreview(false)
    onClose()
  }

  return (
    <DialogRoot
      lazyMount
      open={isOpen}
      onOpenChange={({ open }) => {
        // Don't close if the image modal is open
        if (!open && !isImageModalOpen) {
          handleClose()
        }
      }}
      closeOnInteractOutside={true}
      modal={true}
    >
      <DialogBackdrop />
      <DialogContent>
        <DialogHeader>{t('networks.create.modal.title')}</DialogHeader>
        <DialogCloseTrigger />
        <FormProvider {...methods}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <DialogBody>
              <VStack gap={6} alignItems="stretch">
                <Field.Root required>
                  <Field.Label>
                    {t('networks.create.form.name.label')}
                  </Field.Label>
                  <Input
                    {...methods.register('name', { required: true })}
                    placeholder={t('networks.create.form.name.placeholder')}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>
                    {t('networks.create.form.description.label')}
                  </Field.Label>
                  <Textarea
                    {...methods.register('description')}
                    placeholder={t(
                      'networks.create.form.description.placeholder'
                    )}
                    rows={4}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>
                    {t('networks.create.form.logo.label')}
                  </Field.Label>
                  <ImageDropzoneForm
                    onFileChange={handleLogoChange}
                    onDelete={handleLogoDelete}
                    preview={logoPreview}
                    aspectRatio={1}
                    maxFiles={1}
                    onImageModalOpenChange={setIsImageModalOpen}
                  />
                </Field.Root>
              </VStack>
            </DialogBody>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={handleClose}
                disabled={loading}
              >
                {t('global:cancel')}
              </Button>
              <Button
                type="submit"
                colorPalette="brand"
                loading={loading}
                disabled={loading}
              >
                <FaPlus />
                {t('networks.create.form.submit')}
              </Button>
            </DialogFooter>
          </form>
        </FormProvider>
      </DialogContent>
    </DialogRoot>
  )
}
