import { chakra } from '@chakra-ui/react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

// The shared colour square (also on the white-label screens).
import { ColorPickerPopover } from '@/components/molecules/ColorPicker/ColorPickerPopover'

import { VARIANT_COLOR_PALETTE } from './variantColorUtils'

const DOT_SIZE = '12px'

/**
 * The colour dot at the start of a value chip (COM-247): a button opening a
 * colour square. Dragging previews locally; the form only gets the colour on
 * release, so the whole variants editor does not re-render every frame.
 */
export function ValueColorDot({
  label,
  color,
  onCommit,
}: {
  label: string
  color?: string | null
  onCommit: (hex: string) => void
}) {
  const { t } = useTranslation()
  const [preview, setPreview] = useState<string | null>(null)
  const shown = preview ?? color ?? VARIANT_COLOR_PALETTE[0]

  return (
    <ColorPickerPopover
      value={shown}
      fallback={VARIANT_COLOR_PALETTE[0]}
      label={t('pooling.form.variants.colors.pick', { label })}
      onChange={setPreview}
      onCommit={(hex) => {
        setPreview(null)
        onCommit(hex)
      }}
      // Dragged back to the stored colour, nothing is committed: drop the
      // preview on close so it never masks a later change of `color`.
      onOpenChange={(open) => {
        if (!open) setPreview(null)
      }}
      trigger={
        <chakra.button
          type="button"
          display="block"
          flexShrink={0}
          p="0"
          borderRadius="full"
          borderWidth="1px"
          borderColor="border.emphasized"
          cursor="pointer"
          // The picker's trigger recipe sizes it like an input (about 40 px):
          // inline styles keep the dot chip-sized whatever the recipe says.
          style={{
            backgroundColor: shown,
            width: DOT_SIZE,
            height: DOT_SIZE,
            minWidth: DOT_SIZE,
            minHeight: DOT_SIZE,
          }}
          _hover={{ transform: 'scale(1.15)' }}
          _focusVisible={{
            outline: '2px solid',
            outlineColor: 'colorPalette.focusRing',
            outlineOffset: '1px',
          }}
        />
      }
    />
  )
}
