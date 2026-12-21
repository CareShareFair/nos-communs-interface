import { Box } from '@chakra-ui/react'

import { Avatar } from '@/components/ui/avatar'

import type { StockOwner } from './stockOwners'

type Props = {
  owner: StockOwner
  /** Units taken from this line, as a counter over the picture (like a notification badge). */
  count: number
  /** The background the avatar sits on: the ring around it and its counter is cut from it. */
  ring: string
  /** The line is left out of the combination: greyed. */
  muted?: boolean
  /** For the pointer: the name the picture stands for. */
  title?: string
}

/**
 * Who lends a line of a combination, as a picture (COM-279): the logo of the community or the
 * avatar of the person, their initials without one, with the units taken there over it.
 * Decorative: the text beside it (or hidden in it) says the name and the count.
 */
export const OwnerAvatar = ({
  owner,
  count,
  ring,
  muted = false,
  title,
}: Props) => (
  <Box
    as="span"
    position="relative"
    display="inline-flex"
    flexShrink={0}
    title={title}
    data-testid="stock-owner"
    data-kind={owner.kind}
    data-muted={muted || undefined}
    opacity={muted ? 0.45 : 1}
    filter={muted ? 'grayscale(1)' : undefined}
    transition="opacity 0.15s, filter 0.15s"
  >
    <Avatar
      aria-hidden
      name={owner.label}
      src={owner.src ?? undefined}
      size="md"
      bg="bg.emphasized"
      color="fg"
      fontWeight="bold"
      borderWidth="2px"
      borderColor={ring}
    />
    <Box
      as="span"
      aria-hidden
      position="absolute"
      top="-1.5"
      insetEnd="-1.5"
      minW="5"
      h="5"
      px="1"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      rounded="full"
      bg="fg"
      color="bg"
      fontSize="xs"
      lineHeight="1"
      fontWeight="bold"
      borderWidth="2px"
      borderColor={ring}
      data-testid="stock-owner-count"
    >
      {count}
    </Box>
  </Box>
)
