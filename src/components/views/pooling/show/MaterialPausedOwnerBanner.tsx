import { useMutation } from '@apollo/client/react'
import { Box, Heading, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaPause, FaPlay } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { Button as UiButton } from '@/components/ui/button'
import { useColorModeValue } from '@/components/ui/color-mode'
import {
  MaterialMaintenanceLogBookDocument,
  MyMaterialsDocument,
  PublishMaterialDocument,
  ShowMaterialDocument,
} from '@/graphql/api/generated'
import { useTracking } from '@/hooks/useTracking'

type MaterialPausedOwnerBannerProps = {
  material: { id: string; slug: string }
  refetchShowMaterialVariables: {
    id: string
    statuses: string[]
  }
}

/**
 * High-visibility centered banner (Chakra marketing “banner centered” pattern) when the owner
 * views their own paused listing: explains state and offers one-click republish.
 */
export const MaterialPausedOwnerBanner = ({
  material,
  refetchShowMaterialVariables,
}: MaterialPausedOwnerBannerProps) => {
  const { t } = useTranslation()
  const { captureEvent } = useTracking()
  const [publishMaterial, { loading }] = useMutation(PublishMaterialDocument)

  const surfaceBg = useColorModeValue('orange.50', 'orange.950')
  const borderColor = useColorModeValue('orange.200', 'orange.400')
  const iconBg = useColorModeValue('orange.100', 'orange.900')

  const refetchQueries = [
    {
      query: ShowMaterialDocument,
      variables: refetchShowMaterialVariables,
    },
    { query: MyMaterialsDocument },
    {
      query: MaterialMaintenanceLogBookDocument,
      variables: {
        id: material.id,
        first: 5,
      },
    },
  ]

  const handlePublish = () => {
    captureEvent('material_publish_started', {
      material_id: material.id,
      material_slug: material.slug,
      source: 'material_show_paused_banner',
    })

    publishMaterial({
      variables: { id: material.id },
      refetchQueries,
      onCompleted: () => {
        captureEvent('material_published', {
          material_id: material.id,
          material_slug: material.slug,
          source: 'material_show_paused_banner',
          new_status: 'published',
        })
        toast.success(t('toasts:pooling.my_materials.actions.publish.success'))
      },
      onError: (error) => {
        captureEvent('material_publish_error', {
          material_id: material.id,
          material_slug: material.slug,
          error_message: error.message,
          source: 'material_show_paused_banner',
        })
      },
    })
  }

  return (
    <Box
      role="status"
      aria-live="polite"
      w="full"
      rounded="xl"
      borderWidth="2px"
      borderColor={borderColor}
      bg={surfaceBg}
      py={{ base: 6, md: 8 }}
      px={{ base: 4, md: 10 }}
      mb={{ base: 6, md: 8 }}
      boxShadow="sm"
    >
      <VStack gap={5} maxW="3xl" mx="auto" textAlign="center" align="center">
        <Box
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          rounded="full"
          bg={iconBg}
          color="orange.fg"
          p={3}
          fontSize="2xl"
        >
          <FaPause aria-hidden />
        </Box>
        <VStack gap={2}>
          <Heading
            as="p"
            size="lg"
            fontWeight="bold"
            color="fg"
            lineHeight="short"
          >
            {t('pooling.show.pausedOwnerBanner.title')}
          </Heading>
          <Text color="fg.muted" fontSize="md" maxW="2xl">
            {t('pooling.show.pausedOwnerBanner.description')}
          </Text>
        </VStack>
        <UiButton
          size="lg"
          colorPalette="green"
          loading={loading}
          onClick={handlePublish}
        >
          <FaPlay />
          {t('pooling.show.pausedOwnerBanner.publish')}
        </UiButton>
      </VStack>
    </Box>
  )
}
