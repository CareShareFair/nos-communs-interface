import { useMutation, useQuery } from '@apollo/client/react'
import { Box, Field, Flex, Input, Textarea, VStack } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import { Button } from '@/components/ui/button'
import {
  EditFormNetworkDocument,
  UpdateNetworkDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useNavigate, useParams } from '@/routing'
import { Base64File, base64ToFile, fileToBase64 } from '@/utils/image'

import { getRandomNetworkColor } from './networkColorPalette'
import { NetworkColorPickerField } from './NetworkColorPickerField'

type NetworkInformationFormData = {
  name: string
  description?: string
  /**
   * The network's own mark, and deliberately not called `logo`.
   *
   * `logo` is now the horizontal lockup the white-label feature composes at activation. What
   * someone uploads here is the square image everything else draws in a circle — the context
   * switcher, the member lists, the cards — so it belongs to `squareIcon` and writing it to
   * `logo` would both replace the composed header and leave every avatar unchanged.
   */
  squareIcon?: Base64File
  primaryColor: string
}

export const InformationFormBlock = () => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { slug } = useParams<{ slug: string }>()
  const [logoPreview, setLogoPreview] = useState<string | false>(false)
  const [isImageModalOpen, setIsImageModalOpen] = useState(false)
  const [removeSquareIcon, setRemoveSquareIcon] = useState(false)

  const { data, loading } = useQuery(EditFormNetworkDocument, {
    variables: {
      id: generatePath(NetworksRoutes.IRI, { slug: slug! }),
    },
    skip: !slug,
  })

  const network = data?.network

  const methods = useForm<NetworkInformationFormData>({
    defaultValues: {
      name: '',
      description: '',
      squareIcon: undefined,
      primaryColor: '',
    },
  })

  // Update form when network data is loaded. Networks without a primary color
  // yet get a random on-brand suggestion (persisted only if the user saves).
  useEffect(() => {
    if (network) {
      methods.reset({
        name: network.name || '',
        description: network.description || '',
        squareIcon: undefined,
        primaryColor: network.primaryColor || getRandomNetworkColor(),
      })
    }
  }, [network, methods])

  const { handleSubmit, setValue } = methods

  // Sync preview with server value only when server value changes.
  // This avoids re-injecting the previous logo right after a local delete click.
  useEffect(() => {
    setLogoPreview(network?.squareIcon?.contentUrl ?? false)
    setRemoveSquareIcon(false)
  }, [network?.squareIcon?.contentUrl])

  const handleLogoChange = (file: File, closeModal: () => void) => {
    setIsImageModalOpen(false)
    fileToBase64(file).then((base64File) => {
      setValue('squareIcon', base64File)
      setLogoPreview(base64File.base64)
      setRemoveSquareIcon(false)
      closeModal()
    })
  }

  const handleLogoDelete = () => {
    setValue('squareIcon', undefined)
    setLogoPreview(false)
    setRemoveSquareIcon(true)
  }

  const [updateNetwork, { loading: updating }] = useMutation(
    UpdateNetworkDocument,
    {
      refetchQueries: [
        {
          query: EditFormNetworkDocument,
          variables: {
            id: generatePath(NetworksRoutes.IRI, { slug: slug! }),
          },
        },
      ],
    }
  )

  const onSubmit = async (formData: NetworkInformationFormData) => {
    if (!network) return

    const { squareIcon, ...input } = formData

    try {
      const result = await updateNetwork({
        variables: {
          input: {
            id: network.id,
            name: input.name,
            description: input.description || undefined,
            squareIcon: squareIcon ? base64ToFile(squareIcon) : undefined,
            removeSquareIcon: removeSquareIcon || undefined,
            primaryColor: input.primaryColor || undefined,
          },
        },
      })

      if (result.data?.updateNetwork?.network) {
        toast.success(t('toasts:networks.update.success'))
        if (result.data.updateNetwork.network.slug !== network.slug) {
          navigate(
            generatePath(NetworksRoutes.Edit, {
              slug: result.data.updateNetwork.network.slug,
            })
          )
        }
      }
    } catch (error) {
      toast.error(t('toasts:networks.update.error'))
    }
  }

  if (loading) {
    return null
  }

  if (!network) {
    return null
  }

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack gap={8} alignItems="stretch">
            <Flex
              direction={{ base: 'column', md: 'row' }}
              gap={{ base: 6, md: 10 }}
              align="flex-start"
            >
              <VStack flex="1" gap={6} alignItems="stretch" w="full" minW={0}>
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
                  <Field.HelperText>
                    {t('networks.edit.informations.descriptionHelp')}
                  </Field.HelperText>
                </Field.Root>
              </VStack>

              <Box w={{ base: 'full', md: '17rem' }} flexShrink={0}>
                <Field.Root>
                  <Field.Label>
                    {t('networks.create.form.logo.label')}
                  </Field.Label>
                  <ImageDropzoneForm
                    variant="logoCard"
                    onFileChange={handleLogoChange}
                    onDelete={handleLogoDelete}
                    preview={logoPreview}
                    name={network.name}
                    triggerLabel={
                      logoPreview
                        ? t('networks.create.form.logo.replace')
                        : t('networks.create.form.logo.add')
                    }
                    hint={t('networks.create.form.logo.hint')}
                    aspectRatio={1}
                    maxFiles={1}
                    onImageModalOpenChange={setIsImageModalOpen}
                  />
                </Field.Root>

                <Controller
                  control={methods.control}
                  name="primaryColor"
                  render={({ field }) => (
                    <NetworkColorPickerField
                      label={t('networks.create.form.color.label')}
                      hint={t('networks.create.form.color.hint')}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              </Box>
            </Flex>

            <Flex justify="flex-end">
              <Button
                type="submit"
                colorPalette="brand"
                loading={updating}
                disabled={updating}
              >
                <FaSave />
                {t('global:save')}
              </Button>
            </Flex>
          </VStack>
        </form>
      </Box>
    </FormProvider>
  )
}
