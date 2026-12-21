import { Flex, HStack, Spinner, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaFileAlt } from 'react-icons/fa'

type ContractGenerationPendingProps = {
  isReportOnly: boolean
  term?: string | null
}

export function ContractGenerationPending({
  isReportOnly,
  term,
}: ContractGenerationPendingProps) {
  const { t } = useTranslation()

  return (
    <HStack
      gap={4}
      p={4}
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
        <FaFileAlt size={16} />
      </Flex>
      <VStack align="start" gap={0} flex={1}>
        <Text fontWeight="semibold" fontSize="md">
          {isReportOnly
            ? t('pooling.booking.show.documents.report')
            : (term ?? t('pooling.booking.show.documents.contract'))}
        </Text>
        <HStack gap={2}>
          <Spinner size="xs" color="fg.muted" />
          <Text fontSize="sm" color="fg.muted">
            {t('pooling.booking.show.contract.pending')}
          </Text>
        </HStack>
      </VStack>
    </HStack>
  )
}
