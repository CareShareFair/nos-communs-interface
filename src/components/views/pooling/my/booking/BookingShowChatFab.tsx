import { Box, Drawer, Flex, IconButton, Text } from '@chakra-ui/react'
import React, { memo, useState } from 'react'
import { FieldValues, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { LuMessageCircle, LuMinimize2 } from 'react-icons/lu'

import { ExpandingOnFocusButton } from '@/components/atoms/Button/ExpandingOnFocusButton'
import { BookingChatColumn } from '@/components/views/pooling/my/booking/BookingChatColumn'

type BookingShowChatFabProps = {
  bookingIri: string
  isCircle: boolean
  discussionId: string | undefined
  hasDiscussion: boolean
  form: UseFormReturn<FieldValues>
  onSubmit: (data: FieldValues) => void
  onScrollContainerRef: (el: HTMLDivElement | null) => void
}

const BookingShowChatFabBase = ({
  bookingIri,
  isCircle,
  discussionId,
  hasDiscussion,
  form,
  onSubmit,
  onScrollContainerRef,
}: BookingShowChatFabProps) => {
  const { t } = useTranslation()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      {/* Floating action button */}
      {/* Nos Communs : au-dessus de la barre du bas sur téléphone. */}
      <Box
        position="fixed"
        bottom={{ base: 'calc(110px + env(safe-area-inset-bottom))', md: 6 }}
        right={{ base: 4, md: 6 }}
        zIndex={50}
      >
        <Box position="relative" display="inline-block">
          <IconButton
            aria-label={t('pooling.booking.chat.openChat')}
            title={t('pooling.booking.chat.openChat')}
            onClick={() => setIsOpen(true)}
            colorPalette="brand"
            borderRadius="full"
            w="58px"
            h="58px"
            boxShadow="xl"
            _hover={{ transform: 'scale(1.05)' }}
            transition="transform 0.15s"
          >
            <LuMessageCircle size={24} />
          </IconButton>
          {hasDiscussion && (
            <Box
              position="absolute"
              top="-2px"
              right="-2px"
              w="12px"
              h="12px"
              borderRadius="full"
              bg="brand.500"
              borderWidth="2px"
              borderColor="bg"
            />
          )}
        </Box>
      </Box>

      {/* Chat drawer */}
      <Drawer.Root
        open={isOpen}
        onOpenChange={(details) => {
          if (!details.open) setIsOpen(false)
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
                  onClick={() => setIsOpen(false)}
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
    </>
  )
}

export const BookingShowChatFab = memo(BookingShowChatFabBase)
