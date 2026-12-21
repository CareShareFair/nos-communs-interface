import { HStack, Stack } from '@chakra-ui/react'
import { useMemo } from 'react'

import { PreviewAccordion } from './PreviewAccordion'
import { PreviewDescription } from './PreviewDescription'
import { PreviewHeader, PreviewMedia } from './PreviewHeader'
import {
  type PickupInstance,
  pickupPlaces,
  type PreviewCta,
  type PreviewMaterial,
} from './previewUtils'

type Props = {
  material: PreviewMaterial
  cta: PreviewCta
  pickupInstances: ReadonlyArray<PickupInstance | undefined>
  distance?: number | null
  forCircleName: string | null
  priceLabel: string | null
  stock: number
  quantity: number
  /** Dates of the search, marked on the calendar. */
  dates?: { from: string | null; to: string | null }
}

/**
 * The thumbnail and the header, the description (cut after ten lines), then the details folded
 * in groups (`PreviewAccordion`), so that the panel fits the window without scrolling, a phone's
 * bottom sheet included: there every part tightens a notch. The pickup places are told by the
 * header's pill, the map and the row.
 */
export const PreviewBody = ({
  material,
  cta,
  pickupInstances,
  distance,
  ...details
}: Props) => {
  const places = useMemo(
    () => pickupPlaces(material, pickupInstances),
    [material, pickupInstances]
  )

  return (
    <Stack
      gap={{ base: 2, md: 3 }}
      px={{ base: 4, md: 6 }}
      py={{ base: 2, md: 3 }}
      textStyle="sm"
    >
      <HStack align="flex-start" gap={{ base: 3, md: 4 }}>
        <PreviewMedia material={material} />
        <PreviewHeader
          material={material}
          cta={cta}
          distance={distance}
          pickupPlaceCount={places.filter((place) => place.count > 0).length}
        />
      </HStack>
      {material.description?.trim() && (
        <PreviewDescription description={material.description.trim()} />
      )}
      <PreviewAccordion material={material} {...details} />
    </Stack>
  )
}
