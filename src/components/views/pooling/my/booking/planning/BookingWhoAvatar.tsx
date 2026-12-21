import { Image } from '@chakra-ui/react'

import { Avatar } from '@/components/ui/avatar'

import type { PlanningBooking } from './planningLayout'

type Props = {
  booking: Pick<PlanningBooking, 'user' | 'circle'>
  /** Width and height, in pixels. */
  size?: number
}

/**
 * Who borrows, as a tiny picture on a planning bar: the community's logo (a rounded square) or
 * the person's avatar, their initials when they have none. Decorative: the name is beside it.
 */
export const BookingWhoAvatar = ({ booking, size = 18 }: Props) => {
  const circle = booking.circle
  const name = circle?.name ?? booking.user?.fullname
  if (!name) return null
  return (
    <Avatar
      aria-hidden
      name={name}
      src={
        (circle ? circle.logo?.contentUrl : booking.user?.avatar?.contentUrl) ??
        undefined
      }
      flexShrink={0}
      // Chakra sizes an avatar and its initials through these two variables.
      css={{
        '--avatar-size': `${size}px`,
        '--avatar-font-size': `${Math.round(size / 2)}px`,
      }}
      borderRadius={circle ? 'sm' : 'full'}
      bg="bg.inverted"
      color="fg.inverted"
    />
  )
}

/** A material's picture as a small rounded thumbnail; nothing when it has none. */
export const MaterialThumb = ({
  src,
  size = 16,
}: {
  src?: string
  size?: number
}) =>
  src ? (
    <Image
      src={src}
      alt=""
      loading="lazy"
      boxSize={`${size}px`}
      flexShrink={0}
      borderRadius="sm"
      objectFit="cover"
      bg="white"
    />
  ) : null
