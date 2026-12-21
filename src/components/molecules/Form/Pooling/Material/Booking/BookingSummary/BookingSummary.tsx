import { BorrowerBookingSummary } from './BorrowerBookingSummary'
import { OwnerBookingSummary } from './OwnerBookingSummary'
import { Props } from './types'

/**
 * Last step of the booking form. Someone managing the material books it directly (for
 * themselves, a friend, or a member): no message to send, the booking is confirmed at once.
 * Anyone else sends a request to the owner.
 */
export const BookingSummary = (props: Props) =>
  props.isOwner ? (
    <OwnerBookingSummary {...props} />
  ) : (
    <BorrowerBookingSummary {...props} />
  )
