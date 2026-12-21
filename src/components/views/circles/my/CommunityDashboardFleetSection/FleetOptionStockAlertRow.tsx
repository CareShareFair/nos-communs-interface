import {
  Badge,
  Box,
  HStack,
  IconButton,
  Image,
  Link as ChakraLink,
  Text,
} from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuSettings2, LuTriangleAlert } from 'react-icons/lu'

import { MaterialFormSteps } from '@/components/molecules/Form/Pooling/Material/types'
import { Tooltip } from '@/components/ui/tooltip'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link as RouterLink } from '@/routing'
import {
  getMaterialThumbnailContainerProps,
  getMaterialThumbnailImageFitProps,
  isImagePlaceholderSrc,
} from '@/utils/image'

import {
  FLEET_ALERT_STACK_PX,
  FLEET_ALERT_THUMB_PX,
} from './fleetSectionConstants'
import type { FleetOptionStockAlertParsed } from './fleetSectionModel'

type Props = {
  row: FleetOptionStockAlertParsed
  placeholderImage: string
  placeholderBackdrop: string
  onOpenStock: (row: FleetOptionStockAlertParsed) => void
}

export const FleetOptionStockAlertRow = ({
  row,
  placeholderImage,
  placeholderBackdrop,
  onOpenStock,
}: Props) => {
  const { t } = useTranslation()
  const { generateContextualPath } = useContextualPath()
  const shortageCount = row.recommendedRestockQuantity
  const hasShortage =
    row.projectedReservationShortage &&
    shortageCount != null &&
    shortageCount > 0
  const materialBgSrc = row.materialMainPictureUrl?.trim() || placeholderImage
  const optionOverlaySrc = row.optionMainPictureUrl?.trim() || null

  return (
    <Box borderWidth="1px" borderColor="border" borderRadius="md" px={3} py={2}>
      <HStack justify="space-between" align="flex-start" wrap="wrap" gap={3}>
        <HStack align="flex-start" gap={3} minW={0} flex="1">
          <Box
            position="relative"
            w={
              optionOverlaySrc
                ? `${FLEET_ALERT_STACK_PX}px`
                : `${FLEET_ALERT_THUMB_PX}px`
            }
            h={
              optionOverlaySrc
                ? `${FLEET_ALERT_STACK_PX}px`
                : `${FLEET_ALERT_THUMB_PX}px`
            }
            flexShrink={0}
            alignSelf="flex-start"
          >
            <Box
              position="absolute"
              top={0}
              left={0}
              w={`${FLEET_ALERT_THUMB_PX}px`}
              h={`${FLEET_ALERT_THUMB_PX}px`}
              borderRadius="md"
              overflow="hidden"
              zIndex={0}
              bg={isImagePlaceholderSrc(materialBgSrc) ? undefined : 'bg.muted'}
              {...getMaterialThumbnailContainerProps(
                materialBgSrc,
                placeholderBackdrop
              )}
            >
              <Image
                w="full"
                h="full"
                src={materialBgSrc}
                alt=""
                aria-hidden
                {...getMaterialThumbnailImageFitProps(materialBgSrc)}
              />
            </Box>
            {optionOverlaySrc ? (
              <Image
                position="absolute"
                bottom={0}
                right={0}
                w={`${FLEET_ALERT_THUMB_PX}px`}
                h={`${FLEET_ALERT_THUMB_PX}px`}
                borderRadius="md"
                objectFit="cover"
                src={optionOverlaySrc}
                alt={row.optionTitle}
                zIndex={1}
                borderWidth="2px"
                borderColor="border"
                boxShadow="md"
              />
            ) : null}
          </Box>
          <Box minW={0} flex="1">
            {hasShortage ? (
              <>
                <ChakraLink asChild fontSize="sm" fontWeight="semibold">
                  <RouterLink
                    to={generateContextualPath('materialEditStep', {
                      materialSlug: row.materialSlug,
                      step: MaterialFormSteps.Options,
                    })}
                  >
                    {row.optionTitle}
                  </RouterLink>
                </ChakraLink>
                <HStack
                  gap={1.5}
                  align="flex-start"
                  mt={1.5}
                  colorPalette="red"
                  color="fg"
                >
                  <LuTriangleAlert size={16} aria-hidden />
                  <Text fontSize="sm" fontWeight="semibold" lineHeight="short">
                    {t('communities.dashboard.fleet.restockLine', {
                      count: shortageCount,
                    })}
                  </Text>
                </HStack>
              </>
            ) : (
              <>
                <ChakraLink asChild fontSize="sm" fontWeight="semibold">
                  <RouterLink
                    to={generateContextualPath('materialEditStep', {
                      materialSlug: row.materialSlug,
                      step: MaterialFormSteps.Options,
                    })}
                  >
                    {row.optionTitle}
                  </RouterLink>
                </ChakraLink>
                <Text fontSize="sm" color="fg.muted" mt={1}>
                  {t('communities.dashboard.fleet.stockCompact', {
                    stock: row.stockQuantity,
                  })}
                </Text>
                {row.belowThreshold ? (
                  <Badge colorPalette="orange" size="sm" mt={2}>
                    {t('communities.dashboard.fleet.badgeBelowThreshold')}
                  </Badge>
                ) : null}
              </>
            )}
          </Box>
        </HStack>
        <Tooltip content={t('communities.dashboard.fleet.openStockDialog')}>
          <IconButton
            aria-label={t('communities.dashboard.fleet.openStockDialog')}
            size="sm"
            variant="outline"
            onClick={() => onOpenStock(row)}
            flexShrink={0}
          >
            <LuSettings2 size={16} aria-hidden />
          </IconButton>
        </Tooltip>
      </HStack>
    </Box>
  )
}
