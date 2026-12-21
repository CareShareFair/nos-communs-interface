import { useQuery } from '@apollo/client/react'
import { Box, Flex } from '@chakra-ui/react'
import React from 'react'

import { MaterialMaintenanceLogBook_EventBookingDocument } from '@/graphql/api/generated'

import { BookingEventCardContent } from './BookingEventCardContent'

interface BookingEventCardProps {
  eventId: string
}

export const BookingEventCard: React.FC<BookingEventCardProps> = ({
  eventId,
}) => {
  const { data, loading } = useQuery(
    MaterialMaintenanceLogBook_EventBookingDocument,
    {
      variables: { id: eventId },
    }
  )

  if (loading || !data?.bookingEvent?.booking) {
    return null
  }

  const event = data.bookingEvent

  return (
    <Box p={4} mb={4} borderWidth="1px" borderRadius="lg">
      <Flex gap={3} align="start">
        {event.booking && <BookingEventCardContent booking={event.booking} />}
      </Flex>
    </Box>
  )
}
