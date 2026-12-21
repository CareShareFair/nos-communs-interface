import { Box } from '@chakra-ui/react'
import { type PointerEvent } from 'react'

/** Midpoints of the card's four borders. */
const SIDES = [
  { top: '-6px', left: 'calc(50% - 6px)' },
  { top: 'calc(50% - 6px)', right: '-6px' },
  { bottom: '-6px', left: 'calc(50% - 6px)' },
  { top: 'calc(50% - 6px)', left: '-6px' },
] as const

/**
 * Round handles shown on the borders of a hovered community card: press one and drag it
 * onto another community to link them (pointer only; the panel's « Liée à » field is the
 * keyboard way). Must sit inside an element with className="group".
 */
export const LinkHandles = ({
  onPointerDown,
}: {
  onPointerDown: (event: PointerEvent<HTMLElement>) => void
}) => (
  <>
    {SIDES.map((side, index) => (
      <Box
        key={index}
        as="span"
        aria-hidden
        // Opts out of the canvas pan (see useGraphZoom).
        data-graph-node
        position="absolute"
        {...side}
        boxSize="12px"
        rounded="full"
        bg="bg.panel"
        borderWidth="2px"
        borderColor="brand.500"
        cursor="crosshair"
        opacity={0}
        transform="scale(0.6)"
        transition="opacity 0.15s, transform 0.15s"
        _groupHover={{ opacity: 1, transform: 'scale(1)' }}
        _hover={{ bg: 'blue.500', transform: 'scale(1.25)' }}
        onPointerDown={onPointerDown}
      />
    ))}
  </>
)
