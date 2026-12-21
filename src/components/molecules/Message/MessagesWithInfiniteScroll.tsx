import { NetworkStatus } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { Box, Flex, Skeleton, Spinner, Stack } from '@chakra-ui/react'
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'

import type { ChatBubble__MessageFragment } from '@/graphql/api/generated'
import { MyBookingDiscussionDocument } from '@/graphql/api/generated'

import { Messages } from './Messages'

const MESSAGES_PAGE_SIZE = 150

const MessageSkeletonItem = React.forwardRef<
  HTMLDivElement,
  { alignRight?: boolean }
>(({ alignRight }, ref) => (
  <Flex
    ref={ref}
    gap={2}
    align="flex-end"
    flexDirection={alignRight ? 'row-reverse' : 'row'}
    justify={alignRight ? 'flex-end' : 'flex-start'}
  >
    <Skeleton borderRadius="full" boxSize="40px" flexShrink={0} />
    <Skeleton height="60px" flex="1" maxW="70%" borderRadius="lg" />
  </Flex>
))
MessageSkeletonItem.displayName = 'MessageSkeletonItem'

const MessagesSkeleton = ({ count = 8 }: { count?: number }) => (
  <Stack gap={3} p={4}>
    {Array.from({ length: count }).map((_, i) => (
      <MessageSkeletonItem key={i} alignRight={i % 2 === 1} />
    ))}
  </Stack>
)

type MessagesWithInfiniteScrollProps = {
  bookingIri: string
  onScrollContainerRef?: (ref: HTMLDivElement | null) => void
  isCircle?: boolean
}

export const MessagesWithInfiniteScroll = ({
  bookingIri,
  onScrollContainerRef,
  isCircle,
}: MessagesWithInfiniteScrollProps) => {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const hasScrolledToBottomRef = useRef(false)
  const lastSkeletonBeforeMessagesRef = useRef<HTMLDivElement | null>(null)
  const [mergedMessages, setMergedMessages] = useState<
    ChatBubble__MessageFragment[]
  >([])
  const [hasOlderLoaded, setHasOlderLoaded] = useState(false)
  const [beforeCursor, setBeforeCursor] = useState<string | undefined>(
    undefined
  )
  const [hasPreviousPage, setHasPreviousPage] = useState(false)
  const isLoadingMoreRef = useRef(false)

  const { data, loading, networkStatus, fetchMore } = useQuery(
    MyBookingDiscussionDocument,
    {
      variables: {
        id: bookingIri,
        last: MESSAGES_PAGE_SIZE,
      },
      skip: !bookingIri,
    }
  )

  const messagesConnection = data?.materialBooking?.discussion?.messages
  const pageInfo = messagesConnection?.pageInfo
  const edges = messagesConnection?.edges ?? []
  const totalCount = messagesConnection?.totalCount ?? 0

  // Sync merged messages and pagination state
  useEffect(() => {
    const nodes = edges
      .map((e) => e?.node)
      .filter((n): n is NonNullable<typeof n> => n != null)

    if (nodes.length === 0) return

    if (!hasOlderLoaded) {
      setMergedMessages(nodes)
      setBeforeCursor(pageInfo?.startCursor ?? undefined)
      setHasPreviousPage(pageInfo?.hasPreviousPage ?? false)
    } else {
      setMergedMessages((prev) => {
        const recentIds = new Set(nodes.map((n) => n.id))
        const older = prev.filter((m) => !recentIds.has(m.id))
        return [...older, ...nodes]
      })
    }
  }, [edges, hasOlderLoaded, pageInfo?.startCursor, pageInfo?.hasPreviousPage])

  useLayoutEffect(() => {
    if (
      mergedMessages.length > 0 &&
      !hasOlderLoaded &&
      !hasScrolledToBottomRef.current
    ) {
      hasScrolledToBottomRef.current = true
      const el = scrollRef.current
      if (el) {
        el.scrollTop = el.scrollHeight
      }
    }
  }, [mergedMessages.length, hasOlderLoaded])

  const setScrollRef = useCallback(
    (el: HTMLDivElement | null) => {
      scrollRef.current = el
      onScrollContainerRef?.(el)
    },
    [onScrollContainerRef]
  )

  const loadOlderMessages = useCallback(async () => {
    const cursorToUse = hasOlderLoaded ? beforeCursor : pageInfo?.startCursor
    const hasMore = hasOlderLoaded ? hasPreviousPage : pageInfo?.hasPreviousPage

    if (!hasMore || !cursorToUse || isLoadingMoreRef.current) return

    isLoadingMoreRef.current = true
    setHasOlderLoaded(true)

    const scrollEl = scrollRef.current
    const scrollHeightBefore = scrollEl?.scrollHeight ?? 0
    const scrollTopBefore = scrollEl?.scrollTop ?? 0

    const result = await fetchMore({
      variables: {
        id: bookingIri,
        last: MESSAGES_PAGE_SIZE,
        before: cursorToUse,
      },
    })

    const newConnection = result.data?.materialBooking?.discussion?.messages
    const newEdges = newConnection?.edges ?? []
    const newPageInfo = newConnection?.pageInfo
    const newNodes = newEdges
      .map((e) => e?.node)
      .filter((n): n is NonNullable<typeof n> => n != null)

    setMergedMessages((prev) => {
      const existingIds = new Set(prev.map((m) => m.id))
      const toPrepend = newNodes.filter((n) => !existingIds.has(n.id))
      return [...toPrepend, ...prev]
    })
    setBeforeCursor(newPageInfo?.startCursor ?? undefined)
    setHasPreviousPage(newPageInfo?.hasPreviousPage ?? false)

    requestAnimationFrame(() => {
      const scrollElAfter = scrollRef.current
      if (scrollElAfter) {
        const scrollHeightAfter = scrollElAfter.scrollHeight
        const heightDiff = scrollHeightAfter - scrollHeightBefore
        scrollElAfter.scrollTop = scrollTopBefore + heightDiff
      }
      isLoadingMoreRef.current = false
    })
  }, [
    bookingIri,
    fetchMore,
    hasOlderLoaded,
    beforeCursor,
    hasPreviousPage,
    pageInfo?.hasPreviousPage,
    pageInfo?.startCursor,
  ])

  const canLoadMore = hasOlderLoaded
    ? hasPreviousPage
    : pageInfo?.hasPreviousPage
  const isRefetching =
    networkStatus === NetworkStatus.refetch ||
    (loading && mergedMessages.length > 0)

  useEffect(() => {
    const scrollEl = scrollRef.current
    const skeletonEl = lastSkeletonBeforeMessagesRef.current
    if (
      !scrollEl ||
      !skeletonEl ||
      !canLoadMore ||
      loading ||
      !hasScrolledToBottomRef.current
    ) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries
        if (entry?.isIntersecting) {
          void loadOlderMessages()
        }
      },
      { root: scrollEl, rootMargin: '0px', threshold: 0 }
    )

    observer.observe(skeletonEl)
    return () => observer.disconnect()
  }, [canLoadMore, loading, loadOlderMessages])

  if (loading && mergedMessages.length === 0) {
    return (
      <Box flex="1" overflowY="auto" minH={0} ref={setScrollRef}>
        <MessagesSkeleton />
      </Box>
    )
  }

  const canLoadMoreOlder = canLoadMore
  const olderCount = Math.max(0, totalCount - mergedMessages.length)
  const showOlderSkeletons = canLoadMoreOlder && olderCount > 0 && !loading

  return (
    <Box
      ref={setScrollRef}
      flex="1"
      overflowY="auto"
      minH={0}
      position="relative"
      display="flex"
      flexDirection="column"
    >
      {isRefetching && mergedMessages.length > 0 && (
        <Flex
          position="absolute"
          top={2}
          left="50%"
          transform="translateX(-50%)"
          zIndex={1}
          justify="center"
        >
          <Spinner size="sm" />
        </Flex>
      )}
      {showOlderSkeletons && (
        <Stack gap={3} p={4} flexShrink={0}>
          {Array.from({ length: olderCount }).map((_, i) => (
            <MessageSkeletonItem
              key={`older-${i}`}
              alignRight={i % 2 === 1}
              ref={
                i === olderCount - 1 ? lastSkeletonBeforeMessagesRef : undefined
              }
            />
          ))}
        </Stack>
      )}
      <Messages
        messages={mergedMessages}
        disableAutoScroll={hasOlderLoaded}
        isCircle={isCircle}
        scrollContainerRef={scrollRef}
        isInScrollContainer
      />
    </Box>
  )
}
