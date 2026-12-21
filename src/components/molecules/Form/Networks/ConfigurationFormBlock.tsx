import { useMutation, useQuery } from '@apollo/client/react'
import {
  Box,
  Flex,
  HStack,
  Icon,
  RadioCard,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useEffect } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaSave } from 'react-icons/fa'
import { LuGlobe, LuLock } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { Button } from '@/components/ui/button'
import {
  EditFormNetworkDocument,
  UpdateNetworkDocument,
} from '@/graphql/api/generated'
import { NetworksRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, useParams } from '@/routing'

type NetworkConfigurationFormData = {
  shareMaterialsWithAllNetworkCommunitiesByDefault: boolean
}

export const ConfigurationFormBlock = () => {
  const { t } = useTranslation()
  const { slug } = useParams<{ slug: string }>()

  const { data, loading } = useQuery(EditFormNetworkDocument, {
    variables: {
      id: generatePath(NetworksRoutes.IRI, { slug: slug! }),
    },
    skip: !slug,
  })

  const network = data?.network

  const methods = useForm<NetworkConfigurationFormData>({
    defaultValues: {
      shareMaterialsWithAllNetworkCommunitiesByDefault: false,
    },
  })

  useEffect(() => {
    if (network) {
      methods.reset({
        shareMaterialsWithAllNetworkCommunitiesByDefault:
          network.shareMaterialsWithAllNetworkCommunitiesByDefault ?? false,
      })
    }
  }, [network, methods])

  const { handleSubmit, watch, setValue } = methods
  const shareDefault = watch('shareMaterialsWithAllNetworkCommunitiesByDefault')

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

  const onSubmit = async (formData: NetworkConfigurationFormData) => {
    if (!network) return

    try {
      const result = await updateNetwork({
        variables: {
          input: {
            id: network.id,
            shareMaterialsWithAllNetworkCommunitiesByDefault:
              formData.shareMaterialsWithAllNetworkCommunitiesByDefault,
          },
        },
      })

      if (result.data?.updateNetwork?.network) {
        toast.success(t('toasts:networks.update.success'))
      }
    } catch (error) {
      toast.error(t('toasts:networks.update.error'))
    }
  }

  if (loading || !network) {
    return null
  }

  const options = [
    {
      value: 'optin',
      icon: LuLock,
      title: t('networks.edit.sharing.optIn.title'),
      description: t('networks.edit.sharing.optIn.description'),
    },
    {
      value: 'all',
      icon: LuGlobe,
      title: t('networks.edit.sharing.all.title'),
      description: t('networks.edit.sharing.all.description'),
    },
  ]

  return (
    <FormProvider {...methods}>
      <Box asChild w="full">
        <form onSubmit={handleSubmit(onSubmit)}>
          <VStack gap={6} alignItems="stretch">
            <RadioCard.Root
              size="lg"
              colorPalette="brand"
              value={shareDefault ? 'all' : 'optin'}
              onValueChange={(e) =>
                setValue(
                  'shareMaterialsWithAllNetworkCommunitiesByDefault',
                  e.value === 'all'
                )
              }
              width="100%"
            >
              <Flex
                gap="4"
                direction={{ base: 'column', md: 'row' }}
                align="stretch"
                width="100%"
              >
                {options.map((option) => (
                  <RadioCard.Item
                    key={option.value}
                    value={option.value}
                    flex="1"
                    minW={0}
                    borderRadius="2xl"
                    _checked={{
                      bg: 'colorPalette.50',
                      borderColor: 'colorPalette.solid',
                      _dark: {
                        bg: 'colorPalette.400/10',
                        borderColor: 'colorPalette.500',
                      },
                    }}
                  >
                    <RadioCard.ItemHiddenInput />
                    <RadioCard.ItemControl
                      flexDirection="column"
                      alignItems="stretch"
                      gap="3"
                    >
                      <HStack
                        justify="space-between"
                        align="flex-start"
                        w="full"
                      >
                        <HStack gap="3" align="center">
                          <Icon as={option.icon} boxSize={5} color="fg" />
                          <RadioCard.ItemText>
                            <Text as="div" fontWeight="bold">
                              {option.title}
                            </Text>
                          </RadioCard.ItemText>
                        </HStack>
                        <RadioCard.ItemIndicator />
                      </HStack>
                      <RadioCard.ItemDescription>
                        {option.description}
                      </RadioCard.ItemDescription>
                    </RadioCard.ItemControl>
                  </RadioCard.Item>
                ))}
              </Flex>
            </RadioCard.Root>

            <Text fontSize="sm" color="fg.muted">
              {t('networks.edit.sharing.help')}
            </Text>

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
