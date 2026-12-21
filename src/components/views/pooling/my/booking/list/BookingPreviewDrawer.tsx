import { useQuery } from '@apollo/client/react'
import { Box, Spinner, Stack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink } from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import {
  DrawerBackdrop,
  DrawerBody,
  DrawerCloseTrigger,
  DrawerContent,
  DrawerHeader,
  DrawerRoot,
  DrawerTitle,
} from '@/components/ui/drawer'
import { BookingShowHeaderCard } from '@/components/views/pooling/my/booking/BookingShowHeaderCard/BookingShowHeaderCard'
import { MyBookingBaseDocument } from '@/graphql/api/generated'
import { useContext } from '@/hooks/useContext'
import { useContextualPath } from '@/hooks/useContextualPath'
import { Link } from '@/routing'

import { BookingTrack } from '../track/BookingTrack'

type Props = {
  /** The booking's id (the last part of its IRI), null when closed. */
  bookingId: string | null
  onClose: () => void
  /** Where the focus goes back once closed: the row that opened it. */
  finalFocusEl: () => HTMLElement | null
}

/**
 * A booking at a glance, beside the list (a sheet on mobile): its header with its status, dates,
 * handover and actions, its track ("Suivi"), and the way to its full page.
 */
export const BookingPreviewDrawer = ({
  bookingId,
  onClose,
  finalFocusEl,
}: Props) => {
  const { t, i18n } = useTranslation()
  const auth = useAuth()
  const { isCircle, contextIri } = useContext()
  const { generateContextualPath } = useContextualPath()
  const { data, loading } = useQuery(MyBookingBaseDocument, {
    variables: { id: `/material_bookings/${bookingId}` },
    skip: !bookingId,
  })
  const booking = data?.materialBooking

  // As the booking page tells the lender from the borrower.
  const side = auth.user?.id === booking?.user?.id ? 'applicant' : 'owner'
  const isOwner =
    side === 'owner' ||
    Boolean(
      isCircle &&
      contextIri &&
      booking?.material?.mainOwnership?.ownerIRI === contextIri
    ) ||
    Boolean(
      booking?.material?.mainOwnershipUser?.id &&
      booking.material.mainOwnershipUser.id === auth.user?.id
    )
  const counterpartName = booking
    ? isOwner
      ? (booking.circle?.name ?? booking.user?.fullname ?? '—')
      : (booking.material?.mainOwnershipCircle?.name ??
        booking.material?.mainOwner?.fullname ??
        '—')
    : ''

  return (
    <DrawerRoot
      open={Boolean(bookingId)}
      onOpenChange={(event: { open: boolean }) => {
        if (!event.open) onClose()
      }}
      placement={{ base: 'bottom', md: 'end' }}
      size={{ base: 'full', md: 'lg' }}
      finalFocusEl={finalFocusEl}
    >
      <DrawerBackdrop />
      <DrawerContent
        roundedTop={{ base: '2xl', md: 'none' }}
        maxH={{ base: '90dvh', md: 'none' }}
      >
        <DrawerHeader>
          <DrawerTitle>
            {t('pooling.booking.listView.preview.title')}
          </DrawerTitle>
        </DrawerHeader>
        <DrawerCloseTrigger />
        <DrawerBody>
          {loading && !booking ? (
            <Box py={10} textAlign="center">
              <Spinner />
            </Box>
          ) : booking ? (
            <Stack gap={4}>
              <BookingShowHeaderCard
                booking={booking}
                isOwner={isOwner}
                side={side}
                counterpartName={counterpartName}
                totalPriceInEuros={(booking.price ?? 0) / 100}
                hasDiscount={Boolean(
                  booking.counterProposalPreviousPriceInEuros
                )}
                canProposeNewPrice={false}
                onEditPrice={() => undefined}
                locale={i18n.language}
                contextOwnerIri={isCircle ? contextIri : null}
              />
              <BookingTrack booking={booking} side={side} />
              <Button asChild variant="outline" alignSelf="flex-start">
                <Link
                  to={generateContextualPath('bookingShow', {
                    id: bookingId ?? '',
                  })}
                >
                  {t('pooling.booking.listView.preview.openPage')}
                  <LuExternalLink />
                </Link>
              </Button>
            </Stack>
          ) : null}
        </DrawerBody>
      </DrawerContent>
    </DrawerRoot>
  )
}
