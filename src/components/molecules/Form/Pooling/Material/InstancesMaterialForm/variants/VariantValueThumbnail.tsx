import { chakra, Image } from '@chakra-ui/react'
import { forwardRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuCamera } from 'react-icons/lu'

import { Tooltip } from '@/components/ui/tooltip'

import { type ImageNode, imageForValue } from './variantImagesUtils'
import type { VariantAxisDraft, VariantValueDraft } from './variantsFormUtils'
import { VariantValuePhotoPicker } from './VariantValuePhotoPicker'

type Props = {
  axes: VariantAxisDraft[]
  axis: VariantAxisDraft
  value: VariantValueDraft
  images: ImageNode[]
}

const Thumb = chakra('button', {
  base: {
    w: '40px',
    h: '40px',
    flex: 'none',
    borderRadius: 'md',
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'fg.subtle',
    cursor: 'pointer',
    _focusVisible: { outline: '2px solid', outlineColor: 'border.focused' },
    _disabled: { cursor: 'not-allowed', opacity: 0.6 },
  },
})

type ThumbButtonProps = React.ComponentProps<typeof Thumb> & {
  src?: string | null
}

/** The 40px square: the photo, or a dashed camera placeholder. */
const ThumbButton = forwardRef<HTMLButtonElement, ThumbButtonProps>(
  ({ src, ...props }, ref) => (
    <Thumb
      ref={ref}
      type="button"
      {...(src
        ? {}
        : { borderWidth: '1px', borderStyle: 'dashed', bg: 'bg.muted' })}
      {...props}
    >
      {src ? (
        <Image src={src} alt="" w="full" h="full" objectFit="cover" />
      ) : (
        <LuCamera aria-hidden />
      )}
    </Thumb>
  )
)
ThumbButton.displayName = 'ThumbButton'

/** Photo of an axis value, opening the photo picker on click. */
export function VariantValueThumbnail({ axes, axis, value, images }: Props) {
  const { t } = useTranslation()
  const label = t('pooling.form.variants.photo.pick', { label: value.label })

  // A photo points at a saved value id: nothing to tag before the first save.
  if (!axis.axisId || !value.valueId) {
    return (
      <Tooltip content={t('pooling.form.variants.photo.saveFirst')}>
        {/* aria-disabled, not disabled: the tooltip needs pointer events. */}
        <ThumbButton
          aria-label={label}
          aria-disabled
          cursor="not-allowed"
          opacity={0.6}
        />
      </Tooltip>
    )
  }

  const image = imageForValue(images, value.valueId)
  return (
    <VariantValuePhotoPicker
      axes={axes}
      axisId={axis.axisId}
      valueId={value.valueId}
      label={value.label}
      images={images}
    >
      <ThumbButton aria-label={label} src={image?.contentUrl} />
    </VariantValuePhotoPicker>
  )
}
