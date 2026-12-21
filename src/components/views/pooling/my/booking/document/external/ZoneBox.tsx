import { Box, Text } from '@chakra-ui/react'
import type React from 'react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

import {
  describeZone,
  type Rect,
  type ZoneId,
  zoneLabel,
} from './signatureZonesUtils'
import { useZoneDrag } from './useZoneDrag'
import { zoneKeyCommand } from './zoneKeyboardUtils'
import { zoneTone } from './zoneTones'

export type ZoneBoxHandlers = {
  onMove: (id: ZoneId, x: number, y: number) => void
  onResizeTo: (id: ZoneId, w: number, h: number) => void
  onNudge: (id: ZoneId, dx: number, dy: number) => void
  onResize: (id: ZoneId, dw: number, dh: number) => void
  onRemove: (id: ZoneId) => void
  /**
   * Escape, or a removal: the focus goes back to the zones panel, onto the removed zone's
   * radio after a removal (the next one to place).
   */
  onEscape: (removed?: ZoneId) => void
}

type Props = ZoneBoxHandlers & {
  id: ZoneId
  rect: Rect
  /** Id of the keyboard help, shared by every zone. */
  describedBy?: string
}

const percent = (value: number) => `${value}%`

/** A placed zone: dragged to move, cornered to resize, and fully usable from the keyboard. */
export const ZoneBox = ({
  id,
  rect,
  describedBy,
  onMove,
  onResizeTo,
  onNudge,
  onResize,
  onRemove,
  onEscape,
}: Props) => {
  const { t } = useTranslation()
  const boxRef = useRef<HTMLDivElement>(null)
  const { draft, boxHandlers, handleHandlers } = useZoneDrag({
    id,
    rect,
    boxRef,
    onMove,
    onResizeTo,
  })
  const shown = draft ?? rect
  const tone = zoneTone(id)

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const command = zoneKeyCommand(event)
    if (!command) return
    // Arrows would scroll the document, Backspace navigate back.
    event.preventDefault()
    event.stopPropagation()
    if (command.type === 'nudge') onNudge(id, command.dx, command.dy)
    else if (command.type === 'resize') onResize(id, command.dw, command.dh)
    else if (command.type === 'remove') {
      onRemove(id)
      onEscape(id)
    } else onEscape()
  }

  return (
    <Box
      ref={boxRef}
      // The dialog leaves Escape to the zone, which hands the focus back to the panel.
      data-zone-box=""
      role="button"
      tabIndex={0}
      aria-label={describeZone(id, rect, t)}
      aria-roledescription={t(
        'pooling.booking.externalDocument.zones.box.roleDescription'
      )}
      aria-describedby={describedBy}
      colorPalette={tone.palette}
      position="absolute"
      // Inline: a class per position would pile up during a drag.
      style={{
        left: percent(shown.x),
        top: percent(shown.y),
        width: percent(shown.w),
        height: percent(shown.h),
      }}
      bg="colorPalette.solid/20"
      borderWidth="2px"
      borderColor={tone.ink}
      borderRadius="sm"
      cursor="move"
      // The drag must not scroll the page or select its text on touch screens.
      touchAction="none"
      userSelect="none"
      overflow="hidden"
      _focusVisible={{
        outline: '3px solid',
        outlineColor: tone.ink,
        outlineOffset: '2px',
      }}
      onKeyDown={onKeyDown}
      {...boxHandlers}
    >
      <Text
        as="span"
        display="inline-block"
        maxW="full"
        px={1}
        fontSize="2xs"
        fontWeight="semibold"
        lineHeight="short"
        color={tone.labelFg}
        bg={tone.labelBg}
        truncate
        pointerEvents="none"
      >
        {zoneLabel(id, t)}
      </Text>
      <Box
        data-testid="zone-resize-handle"
        aria-hidden
        position="absolute"
        right={0}
        bottom={0}
        boxSize={3}
        bg={tone.ink}
        cursor="nwse-resize"
        touchAction="none"
        {...handleHandlers}
      />
    </Box>
  )
}
