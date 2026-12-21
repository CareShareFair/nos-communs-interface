import { Stack } from '@chakra-ui/react'

import { BookingListRow } from '@/components/views/pooling/my/booking/list/BookingListRow'
import type { MyBookingRow } from '@/components/views/pooling/my/booking/list/types'

type Props = {
  bookings: MyBookingRow[]
  side: 'applicant' | 'owner'
}

/**
 * My latest bookings. Nos Communs (17 décembre 2026) : une liste, sur téléphone comme sur PC,
 * avec les lignes de « Mes réservations » (objet, personne, période, où en est la réservation,
 * statut et un seul bouton pour l'étape suivante) au lieu d'un carrousel de cartes.
 */
export const UserBookingsList = ({ bookings, side }: Props) => (
  <Stack as="ul" listStyleType="none" gap={2} width="100%">
    {bookings.map((booking) => (
      <li key={booking.id}>
        <BookingListRow booking={booking} side={side} />
      </li>
    ))}
  </Stack>
)
