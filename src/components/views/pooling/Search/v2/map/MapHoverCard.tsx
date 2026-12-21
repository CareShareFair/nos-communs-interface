import { Box, Flex, Text } from '@chakra-ui/react'
import type { Map as MapLibreMap } from 'maplibre-gl'

import { CardPicture, PinCardBody, SeatCardBody } from './HoverCardBody'
import { boxStyle } from './hoverCardGeometry'
import {
  BORDER,
  MORPH_DURATION,
  morphTransition,
  PIN_CARD_WIDTH,
  SEAT_CARD_WIDTH,
  thumbTo,
} from './hoverCardMorph'
import { CARD_ATTRIBUTE } from './hoverIntent'
import { useHoverCard } from './useHoverCard'
import type { HoverCardData } from './useHoverCardData'
import type { HoverStore } from './useHoverSync'

export { MORPH_DURATION } from './hoverCardMorph'

type Props = {
  /** The map region: the card is laid over it, and kept inside it. */
  region: HTMLElement | null
  map: MapLibreMap | null
  data: HoverCardData
  hover?: HoverStore | null
}

/**
 * The larger card a marker of the map grows into when the pointer rests on it, or the
 * keyboard focus (`hoverIntent.ts`): a result's photo, whole name, owner, "via", pickup place,
 * price, availability and distance; a community's logo, name, town and results on the page,
 * with "See its materials". One overlay for the whole map, laid over the marker: its box,
 * corners and picture morph from the marker's to the card's (instantly with reduced motion),
 * and back when it folds: onto the marker's box read as the folding starts, its short name
 * fading back in, the card itself fading out over the last third so that the marker under it
 * takes over in place — no empty shell, no jump. Each opening is a fresh card on its marker. A click on it does what a click on the marker does. Decorative for
 * assistive tech (`aria-hidden`): the marker's name and the rows tell the same.
 */
export const MapHoverCard = ({ region, map, data, hover = null }: Props) => {
  const { shown, phase, to, key, cardRef, bodyRef } = useHoverCard({
    region,
    map,
    hover,
    resetKey: data,
  })

  if (!shown) {
    return null
  }
  const { target, from, thumbFrom, face } = shown
  const slug = target.element.dataset.slug ?? ''
  const pin = target.kind === 'pin' ? data.pins.get(slug) : undefined
  const seat = target.kind === 'seat' ? data.seats.get(slug) : undefined
  if (!pin && !seat) {
    return null
  }
  const grown = phase === 'open' && to !== null
  const folding = phase === 'closing'
  // The last third of the folding: the card, now on the marker, hands over to it.
  const handOver = `opacity ${MORPH_DURATION / 3}ms linear ${(2 * MORPH_DURATION) / 3}ms`
  const box = grown ? to : from
  const width = target.kind === 'pin' ? PIN_CARD_WIDTH : SEAT_CARD_WIDTH
  const thumb = grown
    ? thumbTo(target.kind, to.width, !!pin?.picture)
    : thumbFrom
  const thumbRadius =
    target.kind === 'seat' || !grown ? `${thumb.width / 2}px` : '12px'

  return (
    <Box
      // One card per opening: never the previous one gliding over from another marker.
      key={key}
      ref={cardRef}
      {...{ [CARD_ATTRIBUTE]: '' }}
      aria-hidden="true"
      data-testid="search-map-hover-card"
      data-kind={target.kind}
      data-phase={grown ? 'open' : phase}
      position="absolute"
      zIndex={3}
      overflow="hidden"
      bg="bg.panel"
      color="fg"
      borderWidth={`${BORDER}px`}
      borderStyle="solid"
      borderColor="brand.solid"
      boxShadow={grown ? 'xl' : 'md'}
      cursor="pointer"
      // Folding: the pointer goes through to whatever is under it.
      pointerEvents={phase === 'closing' ? 'none' : 'auto'}
      outline={target.via === 'focus' ? '3px solid' : undefined}
      outlineColor="brand.border"
      outlineOffset="2px"
      css={{
        _motionReduce: {
          transition: 'none !important',
          '& *': { transition: 'none !important' },
        },
      }}
      style={{
        ...boxStyle(box),
        borderRadius: grown ? '16px' : `${from.height / 2}px`,
        opacity: folding ? 0 : 1,
        transition: [
          morphTransition([
            'left',
            'top',
            'width',
            'height',
            'border-radius',
            'box-shadow',
          ]),
          ...(folding ? [handOver] : []),
        ].join(', '),
      }}
    >
      <Box
        position="absolute"
        overflow="hidden"
        style={{
          ...boxStyle(thumb),
          borderRadius: thumbRadius,
          transition: morphTransition([
            'left',
            'top',
            'width',
            'height',
            'border-radius',
          ]),
        }}
      >
        <CardPicture
          src={pin ? pin.picture : (seat?.logoUrl ?? null)}
          initial={seat ? seat.name.trim().charAt(0).toUpperCase() : undefined}
        />
      </Box>
      {face && (
        <Text
          as="span"
          position="absolute"
          textStyle="sm"
          fontWeight="bold"
          truncate
          style={{
            ...boxStyle(face.box),
            opacity: grown ? 0 : 1,
            // Back in as the card reaches the marker, before handing over to it.
            transition: folding
              ? `opacity ${MORPH_DURATION / 3}ms linear ${MORPH_DURATION / 3}ms`
              : `opacity ${MORPH_DURATION / 3}ms linear`,
          }}
        >
          {face.text}
        </Text>
      )}
      <Flex
        ref={bodyRef}
        direction="column"
        position="absolute"
        top={0}
        left={0}
        style={{
          width: `${width - 2 * BORDER}px`,
          opacity: grown ? 1 : 0,
          transition: grown
            ? `opacity ${MORPH_DURATION}ms linear ${MORPH_DURATION / 3}ms`
            : `opacity ${MORPH_DURATION / 3}ms linear`,
        }}
      >
        {pin ? (
          <PinCardBody info={pin} pinId={target.element.dataset.pinId} />
        ) : (
          seat && <SeatCardBody info={seat} />
        )}
      </Flex>
    </Box>
  )
}
