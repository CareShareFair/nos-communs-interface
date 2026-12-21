import { chakra, Image, SimpleGrid, Text } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'

import {
  PopoverBody,
  PopoverContent,
  PopoverRoot,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover'

import { useTagImageVariant } from './useTagImageVariant'
import { type ImageNode, imageValueIds } from './variantImagesUtils'
import type { VariantAxisDraft } from './variantsFormUtils'

type Props = {
  axes: VariantAxisDraft[]
  axisId: string
  valueId: string
  label: string
  images: ImageNode[]
  /** The trigger, e.g. the value's thumbnail. */
  children: ReactNode
}

const TILE = '56px'

const Tile = chakra('button', {
  base: {
    w: TILE,
    h: TILE,
    borderRadius: 'md',
    borderWidth: '2px',
    borderColor: 'transparent',
    overflow: 'hidden',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    _pressed: { borderColor: 'brand.solid' },
    _disabled: { opacity: 0.5, cursor: 'not-allowed' },
    _focusVisible: { outline: '2px solid', outlineColor: 'border.focused' },
  },
})

/**
 * Toggles which material photos show one axis value. Several photos may carry
 * the same value: clicking a photo tags or untags that photo only. The value's
 * thumbnail is the first tagged photo by position.
 */
export function VariantValuePhotoPicker({
  axes,
  axisId,
  valueId,
  label,
  images,
  children,
}: Props) {
  const { t } = useTranslation()
  const { setValueOnImage, removeValueFromImage, loading } = useTagImageVariant(
    images,
    axes
  )
  const sorted = [...images].sort(
    (a, b) => (a.position ?? 0) - (b.position ?? 0)
  )

  const toggle = (image: ImageNode) =>
    imageValueIds(image).includes(valueId)
      ? removeValueFromImage(image.id, valueId)
      : setValueOnImage(image.id, axisId, valueId)

  return (
    <PopoverRoot
      positioning={{ placement: 'bottom-start' }}
      lazyMount
      unmountOnExit
    >
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent w="auto" maxW="xs">
        <PopoverBody p={3}>
          <PopoverTitle fontWeight="semibold" fontSize="sm" mb={2}>
            {t('pooling.form.variants.photo.pickTitle', { label })}
          </PopoverTitle>
          {sorted.length === 0 ? (
            <Text fontSize="sm" color="fg.muted">
              {t('pooling.form.variants.photo.noImages')}
            </Text>
          ) : (
            <>
              <SimpleGrid columns={4} gap={2}>
                {sorted.map((image, index) => (
                  <Tile
                    key={image.id}
                    type="button"
                    aria-label={
                      image.alt ||
                      t('pooling.form.variants.photo.tile', {
                        index: index + 1,
                      })
                    }
                    aria-pressed={imageValueIds(image).includes(valueId)}
                    disabled={loading}
                    onClick={() => void toggle(image)}
                  >
                    <Image
                      src={image.contentUrl ?? undefined}
                      alt=""
                      w="full"
                      h="full"
                      objectFit="cover"
                    />
                  </Tile>
                ))}
              </SimpleGrid>
              <Text fontSize="xs" color="fg.muted" mt={2}>
                {t('pooling.form.variants.photo.thumbnailHint')}
              </Text>
            </>
          )}
        </PopoverBody>
      </PopoverContent>
    </PopoverRoot>
  )
}
