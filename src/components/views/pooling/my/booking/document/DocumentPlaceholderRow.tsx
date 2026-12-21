import { Badge, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

export function DocumentPlaceholderRow({
  icon,
  title,
  badge,
  subtitle,
  action,
}: {
  icon: React.ReactNode
  title: string
  badge?: string
  subtitle?: string
  /** Takes the badge's place when the row offers something to do. */
  action?: React.ReactNode
}) {
  const { t } = useTranslation()

  return (
    <HStack
      p={{ base: 3, md: 4 }}
      flexWrap="wrap"
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="2xl"
      bg="bg.panel"
    >
      <Flex
        w={10}
        h={10}
        borderRadius="xl"
        bg="whiteAlpha.100"
        _light={{ bg: 'blackAlpha.50' }}
        color="fg.muted"
        align="center"
        justify="center"
        flexShrink={0}
      >
        {icon}
      </Flex>
      <VStack align="start" gap={0} flex={1} minW="10rem">
        <Text fontWeight="semibold" fontSize="md">
          {title}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {subtitle ?? t('pooling.booking.show.documents.willBeGenerated')}
        </Text>
      </VStack>
      {action ? (
        <Flex flexShrink={0}>{action}</Flex>
      ) : badge ? (
        <Badge
          colorPalette="gray"
          variant="outline"
          borderRadius="full"
          px={3}
          py={1}
        >
          {badge}
        </Badge>
      ) : null}
    </HStack>
  )
}
