import { Drawer, Flex, Text } from '@chakra-ui/react'
import React, { memo } from 'react'
import { FieldValues, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuMinimize2 } from 'react-icons/lu'

import { ExpandingOnFocusButton } from '@/components/atoms/Button/ExpandingOnFocusButton'
import { BookingChatColumn } from '@/components/views/pooling/my/booking/BookingChatColumn'

type BookingShowChatDrawerProps = {
  isOpen: boolean
  onClose: () => void
  bookingIri: string
  isCircle: boolean
  discussionId: string | undefined
  form: UseFormReturn<FieldValues>
  onSubmit: (data: FieldValues) => void
  onScrollContainerRef: (el: HTMLDivElement | null) => void
}

const BookingShowChatDrawerBase = ({
  isOpen,
  onClose,
  bookingIri,
  isCircle,
  discussionId,
  form,
  onSubmit,
  onScrollContainerRef,
}: BookingShowChatDrawerProps) => {
  const { t } = useTranslation()

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={(details) => {
        if (!details.open) onClose()
      }}
      placement="end"
      size="md"
      modal={false}
      preventScroll={false}
      closeOnInteractOutside={false}
    >
      <Drawer.Positioner pointerEvents="none">
        <Drawer.Content
          pointerEvents="auto"
          height="100vh"
          maxH="100vh"
          borderRadius="none"
          borderLeftRadius="xl"
          boxShadow="xl"
          display="flex"
          flexDirection="column"
        >
          <Drawer.Header flexShrink={0}>
            <Flex justify="space-between" align="center" w="full">
              <Text fontWeight="bold">{t('pooling.booking.chat.title')}</Text>
              <ExpandingOnFocusButton
                onClick={onClose}
                colorPalette="gray"
                label={t('pooling.booking.chat.minimize')}
                icon={<LuMinimize2 />}
                size="sm"
              />
            </Flex>
          </Drawer.Header>
          <Drawer.Body
            p={4}
            display="flex"
            flexDirection="column"
            flex="1"
            minH={0}
            gap={4}
            overflow="hidden"
          >
            <BookingChatColumn
              variant="drawer"
              bookingIri={bookingIri}
              isCircle={isCircle}
              discussionId={discussionId}
              form={form}
              onSubmit={onSubmit}
              onScrollContainerRef={onScrollContainerRef}
            />
          </Drawer.Body>
        </Drawer.Content>
      </Drawer.Positioner>
    </Drawer.Root>
  )
}

export const BookingShowChatDrawer = memo(BookingShowChatDrawerBase)
