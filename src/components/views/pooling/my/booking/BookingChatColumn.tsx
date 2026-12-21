import { Box, Card, Flex, Input, Kbd, Text, Textarea } from '@chakra-ui/react'
import React from 'react'
import { FieldValues, UseFormReturn } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaPaperPlane } from 'react-icons/fa'
import { LuMaximize2 } from 'react-icons/lu'

import { ExpandingOnFocusButton } from '@/components/atoms/Button/ExpandingOnFocusButton'
import { MessagesWithInfiniteScroll } from '@/components/molecules/Message/MessagesWithInfiniteScroll'
import { useColorModeValue } from '@/components/ui/color-mode'
import { useMyBookingShowStore } from '@/stores/booking/myBookingShowStore'

type BookingChatColumnProps = {
  variant: 'inline' | 'drawer'
  bookingIri: string
  isCircle: boolean
  discussionId: string | undefined
  form: UseFormReturn<FieldValues>
  onSubmit: (data: FieldValues) => void
  onScrollContainerRef: (el: HTMLDivElement | null) => void
}

export const BookingChatColumn = ({
  variant,
  bookingIri,
  isCircle,
  discussionId,
  form,
  onSubmit,
  onScrollContainerRef,
}: BookingChatColumnProps) => {
  const { t } = useTranslation()
  const { handleSubmit, register } = form
  const setChatExpanded = useMyBookingShowStore((s) => s.setChatExpanded)
  const bgAccent = useColorModeValue('gray.100', 'gray.800')

  const handleExpand = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const scrollY = window.scrollY
    setChatExpanded(true)
    requestAnimationFrame(() => {
      window.scrollTo(0, scrollY)
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault()
      handleSubmit(onSubmit)()
    }
  }

  const formContent = (
    <form onSubmit={handleSubmit(onSubmit)}>
      <Input type="hidden" {...register('id')} value={discussionId} />
      <Box w="full">
        <Box
          borderWidth="1px"
          rounded="l2"
          _focusWithin={{
            borderColor: 'border.emphasized',
          }}
        >
          <Textarea
            px="4"
            py="4"
            unstyled
            bg="transparent"
            outline="none"
            width="full"
            resize="none"
            placeholder={t('discussion.form.message.placeholder')}
            {...register('message')}
            onKeyDown={handleKeyDown}
          />
          <Flex
            px="2"
            py="2"
            gap={3}
            justify="space-between"
            alignItems="center"
          >
            {/* Nos Communs : le raccourci clavier n'a pas de sens sur téléphone. */}
            <Flex gap={2} alignItems="center" hideBelow="md">
              <Kbd fontSize="xs">
                {t('discussion.form.message.sendShortcut')}
              </Kbd>
              <Text mb={1} color="gray.500" fontSize="xs">
                {t('discussion.form.message.toSend')}
              </Text>
            </Flex>
            <ExpandingOnFocusButton
              type="submit"
              colorPalette="brand"
              label={t('global:send')}
              icon={<FaPaperPlane />}
            />
          </Flex>
        </Box>
      </Box>
    </form>
  )

  if (variant === 'drawer') {
    return (
      <Flex direction="column" flex="1" minH={0} gap={4}>
        <Box flex="1" minH={0} w="full" display="flex" flexDirection="column">
          <MessagesWithInfiniteScroll
            bookingIri={bookingIri}
            isCircle={isCircle}
            onScrollContainerRef={onScrollContainerRef}
          />
        </Box>
        <Box
          borderTop="1px solid"
          borderColor="gray.200"
          _dark={{ borderColor: 'gray.700' }}
          pt={4}
          flexShrink={0}
        >
          {formContent}
        </Box>
      </Flex>
    )
  }

  return (
    <Card.Root rounded="3xl" p="3" shadow="xl" bg={bgAccent}>
      <Card.Body>
        <Flex direction="column" w="100%" maxH={700} gap={4}>
          <Flex justify="end">
            <ExpandingOnFocusButton
              onClick={handleExpand}
              colorPalette="gray"
              label={t('pooling.booking.chat.expand')}
              icon={<LuMaximize2 />}
              size="sm"
            />
          </Flex>
          <MessagesWithInfiniteScroll
            bookingIri={bookingIri}
            isCircle={isCircle}
            onScrollContainerRef={onScrollContainerRef}
          />
          {formContent}
        </Flex>
      </Card.Body>
    </Card.Root>
  )
}
