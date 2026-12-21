import {
  Box,
  ColorPicker,
  HStack,
  parseColor,
  Portal,
  Text,
} from '@chakra-ui/react'
import { type ReactElement, useMemo, useRef, useState } from 'react'
import { LuPalette } from 'react-icons/lu'

import { IconButton } from '@/components/ui/icon-button'
import type { Appearance } from '@/theme/neutralRamp'

import {
  clampCanvasHsb,
  type Hsb,
  hsbToHex,
  refusedZonePolygon,
} from './canvasGamut'
import { isCompleteHex } from './colorHex'

type Color = ReturnType<typeof parseColor>

const readHsb = (color: Color): Hsb => {
  const hsb = color.toFormat('hsba')

  return {
    hue: hsb.getChannelValue('hue'),
    saturation: hsb.getChannelValue('saturation'),
    brightness: hsb.getChannelValue('brightness'),
  }
}

const toColor = ({ hue, saturation, brightness }: Hsb): Color =>
  parseColor(hsbToHex({ hue, saturation, brightness }))
    .toFormat('hsba')
    .withChannelValue('hue', hue)
    .withChannelValue('saturation', saturation)
    .withChannelValue('brightness', brightness)

/**
 * A colour square in a popover, beside a hex field the screen already has.
 *
 * The field stays the place to type: this only adds a way to reach a colour nobody knows the hex
 * of. Moving the thumb reports every frame through `onChange`, so the preview and the page follow
 * the hand, and stores only through `onCommit`, when the thumb is released — the same rule as the
 * hex field, which saves on blur and not on every keystroke.
 *
 * Given an `appearance`, it becomes a page-colour picker for that mode: the part of the square that
 * would be refused is hatched, and the thumb stops at its edge instead of entering it. Refusing the
 * colour after the fact would mean a page repainted in something the API then turns down.
 */
export const ColorPickerPopover = ({
  value,
  fallback,
  onChange,
  onCommit,
  onOpenChange,
  appearance,
  label,
  refusedLabel,
  trigger,
}: {
  /** What is in the draft, possibly half-typed or empty. */
  value: string
  /** What the square opens on when `value` is not a colour yet. */
  fallback: string
  onChange: (hex: string) => void
  onCommit: (hex: string) => void
  /** The popover opened or closed (after the closing commit). */
  onOpenChange?: (open: boolean) => void
  /** The colour mode whose page this is, which limits the square to that mode's accepted colours. */
  appearance?: Appearance
  /** Accessible name of the trigger. */
  label: string
  /** Caption under the square explaining the hatched zone, shown only when constrained. */
  refusedLabel?: string
  /**
   * Replaces the palette button, e.g. a colour dot. It must render a button forwarding its ref
   * and props; `label` names it through a visually hidden label.
   */
  trigger?: ReactElement
}) => {
  const external = (isCompleteHex(value) ? value : fallback)
    .trim()
    .toUpperCase()

  // The colour is held as HSB rather than re-read from the hex each time: a grey has no hue, so
  // parsing it back would throw the slider to red the moment the thumb touched the left edge.
  const [color, setColor] = useState(() =>
    parseColor(external).toFormat('hsba')
  )
  const [heldHex, setHeldHex] = useState(external)

  // Someone typed in the field or clicked a swatch: follow them. Adjusted during render rather
  // than in an effect so the square never shows the old colour for a frame.
  if (heldHex !== external) {
    setHeldHex(external)
    setColor(parseColor(external).toFormat('hsba'))
  }

  const committed = useRef(external)

  const settle = (next: Color): { color: Color; hex: string } => {
    const hsb = readHsb(next)
    const clamped = appearance ? clampCanvasHsb(hsb, appearance) : hsb

    // The hex comes from the same conversion the bounds were measured on, so a thumb resting on
    // the edge of the hatched zone is a colour the API accepts, not one rounding pushed over it.
    return { color: toColor(clamped), hex: hsbToHex(clamped) }
  }

  const commit = (hex: string) => {
    if (hex === committed.current) return

    committed.current = hex
    onCommit(hex)
  }

  const hue = color.getChannelValue('hue')

  const refusedClipPath = useMemo(() => {
    if (!appearance) return null

    const points = refusedZonePolygon(hue, appearance)
      .map(([x, y]) => `${x.toFixed(2)}% ${y.toFixed(2)}%`)
      .join(', ')

    return `polygon(${points})`
  }, [appearance, hue])

  return (
    <ColorPicker.Root
      value={color}
      format="hsba"
      w="auto"
      // A custom trigger sits inline (e.g. inside a chip): no block wrapper.
      display={trigger ? 'inline-flex' : undefined}
      onOpenChange={({ open }) => {
        if (open) {
          committed.current = external
        } else {
          // A safety net rather than the main path: every release already committed. Closing is
          // the last moment to store what the person is looking at, whatever ended the gesture.
          commit(heldHex)
        }
        onOpenChange?.(open)
      }}
      onValueChange={({ value: next }) => {
        const settled = settle(next)

        setColor(settled.color)
        setHeldHex(settled.hex)
        onChange(settled.hex)
      }}
      onValueChangeEnd={({ value: next }) => commit(settle(next).hex)}
    >
      {trigger ? (
        // The trigger is named by the picker's label (aria-labelledby).
        <ColorPicker.Label srOnly>{label}</ColorPicker.Label>
      ) : null}
      <ColorPicker.Trigger asChild>
        {trigger ?? (
          <IconButton
            aria-label={label}
            variant="outline"
            rounded="lg"
            w="2.6rem"
            h="2.6rem"
            minW="2.6rem"
          >
            <LuPalette />
          </IconButton>
        )}
      </ColorPicker.Trigger>

      <Portal>
        <ColorPicker.Positioner>
          <ColorPicker.Content>
            <ColorPicker.Area position="relative">
              <ColorPicker.AreaBackground />
              {refusedClipPath ? (
                <Box
                  aria-hidden
                  position="absolute"
                  inset={0}
                  pointerEvents="none"
                  clipPath={refusedClipPath}
                  // Striped rather than flat so the zone reads as "not available" on both ends of
                  // the square: pale stripes show on the dark bottom, the veil on the bright top.
                  bg="repeating-linear-gradient(135deg, rgba(255,255,255,0.55) 0 2px, rgba(20,20,20,0.4) 2px 7px)"
                />
              ) : null}
              <ColorPicker.AreaThumb />
            </ColorPicker.Area>

            <HStack w="full">
              <ColorPicker.EyeDropper size="xs" variant="outline" />
              <ColorPicker.ChannelSlider channel="hue" flex="1" />
            </HStack>

            {refusedClipPath && refusedLabel ? (
              <Text textStyle="xs" color="fg.muted">
                {refusedLabel}
              </Text>
            ) : null}
          </ColorPicker.Content>
        </ColorPicker.Positioner>
      </Portal>
    </ColorPicker.Root>
  )
}
