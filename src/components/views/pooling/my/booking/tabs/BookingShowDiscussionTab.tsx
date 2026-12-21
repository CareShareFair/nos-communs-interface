import { Grid, GridItem } from '@chakra-ui/react'
import React, { memo } from 'react'
import { FieldValues, UseFormReturn } from 'react-hook-form'

import { BookingChatColumn } from '@/components/views/pooling/my/booking/BookingChatColumn'
import {
  BookingShowCounterpartCard,
  CounterpartData,
} from '@/components/views/pooling/my/booking/BookingShowCounterpartCard'
import { useMyBookingShowStore } from '@/stores/booking/myBookingShowStore'

import { BookingShowChatDrawer } from './BookingShowChatDrawer'

type BookingShowDiscussionTabProps = {
  bookingIri: string
  isCircle: boolean
  discussionId: string | undefined
  counterpart: CounterpartData
  form: UseFormReturn<FieldValues>
  onSubmit: (data: FieldValues) => void
  onScrollContainerRef: (el: HTMLDivElement | null) => void
}

const BookingShowDiscussionTabBase = ({
  bookingIri,
  isCircle,
  discussionId,
  counterpart,
  form,
  onSubmit,
  onScrollContainerRef,
}: BookingShowDiscussionTabProps) => {
  const isChatExpanded = useMyBookingShowStore((s) => s.isChatExpanded)
  const setChatExpanded = useMyBookingShowStore((s) => s.setChatExpanded)

  return (
    <>
      <Grid
        templateColumns={{ base: '1fr', lg: '1fr 1fr' }}
        gap={4}
        alignItems="start"
      >
        <GridItem>
          <BookingChatColumn
            variant="inline"
            bookingIri={bookingIri}
            isCircle={isCircle}
            discussionId={discussionId}
            form={form}
            onSubmit={onSubmit}
            onScrollContainerRef={onScrollContainerRef}
          />
        </GridItem>
        <GridItem>
          <BookingShowCounterpartCard counterpart={counterpart} />
        </GridItem>
      </Grid>

      <BookingShowChatDrawer
        isOpen={isChatExpanded}
        onClose={() => setChatExpanded(false)}
        bookingIri={bookingIri}
        isCircle={isCircle}
        discussionId={discussionId}
        form={form}
        onSubmit={onSubmit}
        onScrollContainerRef={onScrollContainerRef}
      />
    </>
  )
}

export const BookingShowDiscussionTab = memo(BookingShowDiscussionTabBase)
