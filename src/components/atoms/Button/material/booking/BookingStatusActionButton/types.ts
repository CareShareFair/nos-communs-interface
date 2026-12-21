import type {
  BookingStatusActionButton__MaterialBookingFragment,
  MaterialBookingQuery,
} from '@/graphql/api/generated'

import type { BlockedStatusAction } from './BlockedStatusActionButton'

export type BookingStatusActionButtonBooking = NonNullable<
  MaterialBookingQuery['materialBooking']
>

export type Props = {
  id: string
  booking?: BookingStatusActionButtonBooking
  /** A list row: enough to show the actions, the full booking is loaded on click. */
  actionBooking?: BookingStatusActionButton__MaterialBookingFragment
  /** One action per line, full width: for narrow places such as a card. */
  stacked?: boolean
  /** Transitions shown disabled, with the reason in a tooltip. */
  blockedActions?: BlockedStatusAction[]
  /**
   * Nos Communs : une ligne de liste ne montre que l'étape suivante (la dernière action, si elle
   * fait avancer la réservation) ; les autres restent sur la page de la réservation.
   */
  primaryOnly?: boolean
  /** Nos Communs : prêt, don ou vente, pour dire « Clôturer le prêt / le don / la vente ». */
  listingType?: string | null
}
