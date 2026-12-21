import { useApolloClient, useMutation } from '@apollo/client/react'
import { Flex } from '@chakra-ui/react'
import React, { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { FaTrashAlt } from 'react-icons/fa'
import { toast } from 'react-toastify'

import { refetchActiveApolloQueries } from '@/apollo/refetchActiveQueries'
import { useAuth } from '@/auth/useAuth'
import { MessageAvatar } from '@/components/atoms/Message/MessageAvatar'
import {
  ChatBubble__MessageFragment,
  DeleteMessageDocument,
} from '@/graphql/api/generated'

import {
  ReceiverBubble,
  SenderBubble,
  SystemBubble,
} from '../../atoms/Message/ChatBubble'

const AlwaysScrollToBottom = ({
  scrollContainerRef,
}: {
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
}) => {
  const elementRef = useRef<null | HTMLDivElement>(null)
  useEffect(() => {
    const scrollEl =
      scrollContainerRef?.current ?? elementRef.current?.parentElement
    if (scrollEl) {
      scrollEl.scrollTop = scrollEl.scrollHeight
    }
  })
  return <div ref={elementRef} />
}

export const Messages = ({
  messages,
  maxH,
  disableAutoScroll,
  isCircle,
  scrollContainerRef,
  isInScrollContainer,
}: {
  messages: ChatBubble__MessageFragment[]
  maxH?: string
  disableAutoScroll?: boolean
  isCircle?: boolean
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>
  isInScrollContainer?: boolean
}) => {
  const { t } = useTranslation()
  const auth = useAuth()
  const client = useApolloClient()

  const [deleteMsg] = useMutation(DeleteMessageDocument, {
    update() {
      refetchActiveApolloQueries(client)
    },
  })
  const onDelete = async (message: ChatBubble__MessageFragment) => {
    await deleteMsg({
      variables: {
        id: message.id,
      },
    }).then((r) => {
      if (r.data?.deleteMessage === null) {
        toast.error(t('toasts:discussion.message.delete.error'))
        return
      }
      toast.success(t('toasts:discussion.message.delete.success'))
    })
  }

  return (
    <Flex
      w="100%"
      maxH={maxH}
      overflowY={isInScrollContainer ? 'visible' : 'auto'}
      flexDirection="column"
      flexShrink={0}
    >
      {messages.map((item) => {
        if (!item.author) {
          return (
            <SystemBubble
              key={item.id}
              {...{ item, type: 'system', actions: [] }}
            />
          )
        }
        const isOwnMessage = item.author.slug === auth.user?.slug
        // Circle context: circle-sent messages count as "ours"
        // User context: only messages sent as the user (not circle) count as "ours"
        const isMyMessageInView = isCircle
          ? !!item.sentByCircle
          : isOwnMessage && !item.sentByCircle

        if (isMyMessageInView) {
          return (
            <Flex
              key={item.id}
              w="100%"
              alignItems="flex-end"
              flexDirection="row"
              justifyContent="flex-end"
              mb="1rem"
            >
              <SenderBubble
                key={item.id}
                {...{
                  item,
                  actions: [
                    <FaTrashAlt
                      key={`delete-${item.id}`}
                      onClick={() => onDelete(item)}
                    />,
                  ],
                }}
              />
              <MessageAvatar
                item={item}
                bg="brand.solid"
                color="brand.contrast"
              />
            </Flex>
          )
        }
        return (
          <Flex
            key={item.id}
            w="100%"
            flexDirection="row"
            alignItems="flex-end"
            justifyContent="flex-start"
            mb="1rem"
          >
            <MessageAvatar item={item} bg="brand.300" color="brand.800" />
            <ReceiverBubble {...{ item, actions: [] }} />
          </Flex>
        )
      })}
      {!disableAutoScroll && (
        <AlwaysScrollToBottom scrollContainerRef={scrollContainerRef} />
      )}
    </Flex>
  )
}
