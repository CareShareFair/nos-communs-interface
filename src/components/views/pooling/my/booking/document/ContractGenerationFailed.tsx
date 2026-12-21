import { Button, Flex, HStack, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaFileAlt, FaRedo } from 'react-icons/fa'

import { ContractSignatureStatusText } from './ContractSignatureStatusText'
import type { BookingForDocuments } from './types'

type ContractGenerationFailedProps = {
  booking: BookingForDocuments
  isOwner: boolean
  isReportOnly: boolean
  term?: string | null
  ownerNames?: string[]
  generationError: string | null | undefined
  onRegenerate: () => void
  regenerating: boolean
}

export function ContractGenerationFailed({
  booking,
  isOwner,
  isReportOnly,
  term,
  ownerNames,
  generationError,
  onRegenerate,
  regenerating,
}: ContractGenerationFailedProps) {
  const { t } = useTranslation()
  const borrowerName = booking.contract?.borrowerSignatoryName ?? null
  const owners =
    ownerNames ??
    (booking.contract?.ownerSignatoryName
      ? [booking.contract.ownerSignatoryName]
      : [])

  return (
    <VStack
      align="stretch"
      gap={3}
      p={4}
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="2xl"
      bg="bg.panel"
    >
      <HStack gap={4} align="start">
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
          <ContractSignatureStatusText
            status={booking.contractSignatureStatus}
            ownerNames={owners}
            borrowerName={borrowerName}
          />
          <Text fontSize="sm" color="red.500" mt={1}>
            {generationError ||
              t('pooling.booking.show.contract.failedGeneric')}
          </Text>
          {isOwner && booking.status === 'confirmed' ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void onRegenerate()
              }}
              loading={regenerating}
              alignSelf="start"
              mt={2}
            >
              <FaRedo />
              {t('pooling.booking.show.contract.regenerate')}
            </Button>
          ) : null}
        </VStack>
      </HStack>
    </VStack>
  )
}
