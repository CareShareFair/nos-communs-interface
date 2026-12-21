import { Box, BoxProps, Text } from '@chakra-ui/react'
import { format } from 'date-fns'
import React from 'react'
import { useTranslation } from 'react-i18next'

import {
  MessageMarkdown,
  messageText,
} from '@/components/atoms/Message/MessageMarkdown'
import { TimeAgo } from '@/components/atoms/Message/TimeAgo'
import { useColorModeValue } from '@/components/ui/color-mode'
import { dateFnsLocaleByAppLocale } from '@/utils/date'

import { ChatBubbleProps } from './types'

const DefaultBubble = ({
  item,
  actions,
  alignSelf,
  ml,
  mr,
  mb,
  maxW = '500px',
  dateColor = 'gray.500',
  roundedTop = '3xl',
  type = 'default',
  authorNameColor,
  ...otherProps
}: {
  dateColor?: string
  authorNameColor?: string
  type?: string
} & ChatBubbleProps &
  BoxProps) => {
  const { i18n } = useTranslation()
  const locale = dateFnsLocaleByAppLocale(i18n.language)

  return (
    <Box {...{ alignSelf, ml, mr, mb }} display="flex" gap="0.3rem">
      <Box
        {...{
          maxW,
          roundedTop,
          ...otherProps,
        }}
        px="1rem"
        py="0.2rem"
        boxShadow="md"
      >
        {item.author && authorNameColor && (
          <Text
            fontSize="xs"
            color={authorNameColor}
            mb={1}
            fontWeight="semibold"
          >
            {item.author.fullname}
          </Text>
        )}
        <MessageMarkdown>{messageText(item, i18n)}</MessageMarkdown>
        {item.createdAt && (
          <Text color={dateColor}>
            <em
              title={format(new Date(item.createdAt), 'dd PP, h:mm', {
                locale,
              })}
            >
              <TimeAgo datetime={item.createdAt} />
            </em>
          </Text>
        )}
      </Box>
      <Box as="span" alignSelf="end" fontSize="xs">
        {actions.map((action) => action)}
      </Box>
    </Box>
  )
}

export const SenderBubble = ({ item, actions }: ChatBubbleProps) => {
  const authorNameColor = useColorModeValue('brand.200', 'brand.700')
  return (
    <DefaultBubble
      alignSelf="end"
      mr="1rem"
      bg="brand.solid"
      color="brand.contrast"
      roundedTopLeft="2xl"
      roundedTopRight="2xl"
      roundedBottomLeft="2xl"
      roundedBottomRight="0"
      item={item}
      actions={actions}
      authorNameColor={authorNameColor}
    />
  )
}

export const ReceiverBubble = ({ item, actions }: ChatBubbleProps) => {
  const bg = useColorModeValue('gray.50', 'gray.300')
  const authorNameColor = useColorModeValue('gray.500', 'gray.500')
  return (
    <DefaultBubble
      alignSelf="end"
      ml="1rem"
      bg={bg}
      color="black"
      roundedTopLeft="2xl"
      roundedTopRight="2xl"
      roundedBottomLeft="0"
      roundedBottomRight="2xl"
      item={item}
      actions={actions}
      authorNameColor={authorNameColor}
    />
  )
}
export const SystemBubble = ({ item, actions }: ChatBubbleProps) => {
  return (
    <DefaultBubble
      alignSelf="center"
      mb="1rem"
      border="1px solid"
      borderColor={useColorModeValue('gray.200', 'gray.600')}
      rounded={'3xl'}
      fontSize="2xs"
      color="gray.400"
      dateColor="gray.500"
      item={item}
      type="system"
      actions={actions}
    />
  )
}
