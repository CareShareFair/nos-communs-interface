import {
  Box,
  Drawer,
  Flex,
  HStack,
  Image,
  Stack,
  Text,
  useDisclosure,
} from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuPackage } from 'react-icons/lu'

import { MaterialPicturesDialog } from '@/components/molecules/Material/MaterialPicturesDialog'

import { countedUnits } from '../results/resultRow'
import { formatResultDistance } from '../results/SearchResultRow'
import type { PreviewCta, PreviewMaterial } from './previewUtils'

const Pill = ({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'success' | 'brand' | 'neutral'
}) => (
  <Text
    as="span"
    textStyle="xs"
    fontWeight="bold"
    rounded="full"
    px={2.5}
    py={{ base: 0.5, md: 1 }}
    bg={
      tone === 'success'
        ? 'green.subtle'
        : tone === 'brand'
          ? 'brand.solid'
          : 'bg.muted'
    }
    color={
      tone === 'success'
        ? 'green.fg'
        : tone === 'brand'
          ? 'brand.contrast'
          : 'fg'
    }
  >
    {children}
  </Text>
)

/**
 * Pictures of the preview as a thumbnail beside its header, so the panel fits the window
 * (COM-252): the first picture, the others counted, all of them in the material page's gallery.
 */
export const PreviewMedia = ({ material }: { material: PreviewMaterial }) => {
  const { t } = useTranslation()
  const { open, onOpen, onClose } = useDisclosure()
  const images = (material.images?.edges ?? [])
    .map((edge) => edge?.node)
    .filter((node): node is NonNullable<typeof node> => !!node?.contentUrl)
  // Smaller on phones, so the bottom sheet fits the screen.
  const size = { base: '16', md: '24' }

  if (images.length === 0) {
    return (
      <Flex
        boxSize={size}
        flexShrink={0}
        align="center"
        justify="center"
        rounded="xl"
        bg="bg.muted"
        color="fg.subtle"
        aria-hidden
      >
        <LuPackage size={32} />
      </Flex>
    )
  }

  return (
    <>
      <Box
        position="relative"
        boxSize={size}
        flexShrink={0}
        rounded="xl"
        overflow="hidden"
        bg="bg.muted"
      >
        <Box
          as="button"
          display="block"
          boxSize="full"
          cursor="zoom-in"
          rounded="xl"
          aria-label={t('pooling.search.v2.preview.pictures', {
            count: images.length,
          })}
          onClick={onOpen}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'fg',
            outlineOffset: '-2px',
          }}
        >
          <Image
            src={images[0].contentUrl ?? undefined}
            alt=""
            boxSize="full"
            objectFit="cover"
          />
        </Box>
        {images.length > 1 && (
          <Text
            aria-hidden
            pointerEvents="none"
            position="absolute"
            insetEnd={1.5}
            bottom={1.5}
            textStyle="xs"
            fontWeight="bold"
            rounded="full"
            px={1.5}
            bg="bg.panel"
            color="fg"
            boxShadow="xs"
          >
            +{images.length - 1}
          </Text>
        )}
      </Box>
      <MaterialPicturesDialog
        images={images}
        isOpen={open}
        onClose={onClose}
        materialName={material.name ?? ''}
      />
    </>
  )
}

/**
 * Name (the dialog's title), owner and town, then my relation to it (mine, co-managed),
 * availability, pickup places (when several), distance and category.
 */
export const PreviewHeader = ({
  material,
  cta,
  distance,
  pickupPlaceCount = 0,
}: {
  material: PreviewMaterial
  /** Action of the preview: tells whether the material is mine or co-managed. */
  cta?: PreviewCta
  /** In metres, from the search result. */
  distance?: number | null
  /** Distinct pickup places of the units (`pickupPlaces`): told when several. */
  pickupPlaceCount?: number
}) => {
  const { t, i18n } = useTranslation()
  const relation =
    cta?.kind === 'manage'
      ? t('pooling.search.v2.result.mine')
      : cta?.kind === 'bookCoManaged'
        ? t('pooling.search.v2.preview.coManaged')
        : null
  const circle = material.mainOwnershipCircle
  const person = material.mainOwnershipUser
  const brand = [material.brand, material.model].filter(Boolean).join(' ')
  const owner = circle?.name ?? person?.fullname ?? null
  const city = circle?.city ?? person?.city ?? null
  const subtitle = [brand, owner, city].filter(Boolean).join(' · ')
  // Units are counted only when there are several: "1 available" tells nothing.
  const available = countedUnits(
    material.instanceManagementEnabled,
    material.instances?.totalCount
  )

  return (
    <Stack gap={{ base: 1, md: 1.5 }} flex="1" minW={0}>
      <Drawer.Title
        as="h2"
        fontFamily="heading"
        fontWeight="bold"
        textStyle={{ base: 'lg', md: 'xl' }}
        lineHeight="1.15"
      >
        {material.name}
      </Drawer.Title>
      {subtitle && (
        // One line on phones; the whole of it stays read out, and shown on the page.
        <Text
          textStyle={{ base: 'xs', md: 'sm' }}
          color="fg.muted"
          lineClamp={{ base: 1, md: 'none' }}
        >
          {subtitle}
        </Text>
      )}
      <HStack gap={{ base: 1, md: 1.5 }} wrap="wrap">
        {relation && <Pill tone="brand">{relation}</Pill>}
        {available !== null && (
          <Pill tone="success">
            {t('pooling.search.v2.result.available', { count: available })}
          </Pill>
        )}
        {pickupPlaceCount > 1 && (
          <Pill>
            {t('pooling.search.v2.result.pickupPlaces', {
              count: pickupPlaceCount,
            })}
          </Pill>
        )}
        {typeof distance === 'number' && (
          <Pill>
            {t('pooling.search.v2.result.distance', {
              distance: formatResultDistance(distance, i18n.language),
            })}
          </Pill>
        )}
        {material.category?.name && <Pill>{material.category.name}</Pill>}
      </HStack>
    </Stack>
  )
}
