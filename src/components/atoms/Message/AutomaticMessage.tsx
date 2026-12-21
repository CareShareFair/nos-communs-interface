import { Badge, Box } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { MessageMarkdown } from '@/components/atoms/Message/MessageMarkdown'
import { useColorModeValue } from '@/components/ui/color-mode'

export const AutomaticMessage = ({ content }: { content: string }) => {
  const { t } = useTranslation()

  return (
    <Box my="1" bg={useColorModeValue('gray.300', 'gray.700')} p="3">
      <Badge colorPalette="brand" mb="5">
        {t('discussion.message.automatic')}
      </Badge>
      <MessageMarkdown>{content}</MessageMarkdown>
    </Box>
  )
}
