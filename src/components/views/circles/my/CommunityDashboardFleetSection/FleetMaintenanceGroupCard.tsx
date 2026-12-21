import {
  Box,
  HStack,
  IconButton,
  Image,
  Link as ChakraLink,
  Stack,
  Text,
  VStack,
} from '@chakra-ui/react'
import { createSerializer, parseAsString } from 'nuqs'
import { useTranslation } from 'react-i18next'
import { LuClipboardList } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link as RouterLink } from '@/routing'
import {
  getMaterialThumbnailContainerProps,
  getMaterialThumbnailImageFitProps,
  isImagePlaceholderSrc,
} from '@/utils/image'

import { FLEET_ALERT_THUMB_PX } from './fleetSectionConstants'
import { formatMaintenanceListDayMonth } from './fleetSectionFormat'
import type { FleetMaintenanceGroupParsed } from './fleetSectionModel'

/** Appends `?instance=…` to a material log-book path. */
const serializeInstanceUrl = createSerializer({ instance: parseAsString })

type Props = {
  group: FleetMaintenanceGroupParsed
  placeholderImage: string
  placeholderBackdrop: string
}

export const FleetMaintenanceGroupCard = ({
  group: g,
  placeholderImage,
  placeholderBackdrop,
}: Props) => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const logBookTo = generateContextualPath('materialLogBook', {
    materialSlug: g.materialSlug,
  })
  const pictureSrc = g.materialMainPictureUrl?.trim() || placeholderImage

  return (
    <Box borderWidth="1px" borderColor="border" borderRadius="md" px={3} py={2}>
      <VStack align="stretch" gap={3}>
        <HStack align="flex-start" gap={3} w="100%">
          <Box
            boxSize={`${FLEET_ALERT_THUMB_PX}px`}
            borderRadius="md"
            overflow="hidden"
            flexShrink={0}
            bg={isImagePlaceholderSrc(pictureSrc) ? undefined : 'bg.muted'}
            {...getMaterialThumbnailContainerProps(
              pictureSrc,
              placeholderBackdrop
            )}
          >
            <Image
              w="full"
              h="full"
              src={pictureSrc}
              alt={g.materialName}
              {...getMaterialThumbnailImageFitProps(pictureSrc)}
            />
          </Box>
          <Box minW={0} flex="1">
            <ChakraLink asChild fontSize="sm" fontWeight="semibold">
              <RouterLink to={logBookTo}>{g.materialName}</RouterLink>
            </ChakraLink>
            {g.instanceManagementEnabled && g.instances.length > 1 ? (
              <Text fontSize="xs" color="fg.muted" mt={1}>
                {t('communities.dashboard.fleet.maintenanceBatchHint', {
                  count: g.instances.length,
                })}
              </Text>
            ) : null}
          </Box>
          <Tooltip content={t('communities.dashboard.fleet.logBookLink')}>
            <IconButton asChild size="sm" variant="outline" flexShrink={0}>
              <RouterLink
                to={logBookTo}
                aria-label={t('communities.dashboard.fleet.logBookLink')}
              >
                <LuClipboardList size={16} aria-hidden />
              </RouterLink>
            </IconButton>
          </Tooltip>
        </HStack>
        <Box
          borderWidth="1px"
          borderColor="border"
          borderRadius="sm"
          overflow="hidden"
          bg="bg.subtle"
          w="100%"
          alignSelf="stretch"
        >
          <Stack gap={0}>
            {g.instances.map((inst, instIndex) => {
              const serial =
                inst.serialNumber?.trim() ||
                t('communities.dashboard.fleet.noSerial')
              const shortDate = formatMaintenanceListDayMonth(
                inst.nextScheduledCheck
              )
              const unitLogBookTo = serializeInstanceUrl(logBookTo, {
                instance: inst.materialInstanceId,
              })

              return (
                <Box
                  key={inst.materialInstanceId}
                  borderTopWidth={instIndex > 0 ? '1px' : 0}
                  borderTopColor="border"
                >
                  <ChakraLink
                    asChild
                    display="block"
                    textDecoration="none"
                    color="inherit"
                    _hover={{ bg: 'bg.emphasized' }}
                  >
                    <RouterLink
                      to={unitLogBookTo}
                      aria-label={`${t(
                        'communities.dashboard.fleet.logBookLink'
                      )} — ${serial}`}
                    >
                      <HStack
                        align="flex-start"
                        gap={3}
                        px={3}
                        py={2.5}
                        w="100%"
                      >
                        <Text
                          as="span"
                          fontSize="sm"
                          fontWeight="semibold"
                          fontVariantNumeric="tabular-nums"
                          flexShrink={0}
                          w="2.75rem"
                          textAlign="right"
                          lineHeight="short"
                          colorPalette={inst.isOverdue ? 'red' : undefined}
                          color={inst.isOverdue ? 'fg' : 'fg.muted'}
                        >
                          {shortDate}
                        </Text>
                        <VStack align="stretch" gap={0.5} minW={0} flex="1">
                          <Text
                            fontSize="sm"
                            fontWeight="medium"
                            lineHeight="short"
                          >
                            {serial}
                          </Text>
                          {inst.isOverdue ? (
                            <Text
                              fontSize="xs"
                              color="fg.error"
                              lineHeight="short"
                            >
                              {t('communities.dashboard.fleet.overdue')}
                            </Text>
                          ) : null}
                        </VStack>
                      </HStack>
                    </RouterLink>
                  </ChakraLink>
                </Box>
              )
            })}
          </Stack>
        </Box>
      </VStack>
    </Box>
  )
}
