import { Flex, HStack, Text, VStack } from '@chakra-ui/react'
import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFileAlt } from 'react-icons/fa'

type Props = {
  /** What the documents are called: the contract term, or "report". */
  term: string
  /** Focused once the upload dialog closes: the row that opened it may be gone. */
  titleRef?: Ref<HTMLParagraphElement>
}

export function BookingDocumentsHeader({ term, titleRef }: Props) {
  const { t } = useTranslation()

  return (
    <HStack gap={4} mb={6}>
      <Flex
        w={12}
        h={12}
        borderRadius="xl"
        bg="brand.500/20"
        color="brand.fg"
        _light={{ bg: 'brand.subtle', color: 'brand.fg' }}
        align="center"
        justify="center"
        flexShrink={0}
      >
        <FaFileAlt size={20} />
      </Flex>
      <VStack align="start" gap={0}>
        <Text
          ref={titleRef}
          tabIndex={-1}
          outline="none"
          fontSize="lg"
          fontWeight="bold"
        >
          {t('pooling.booking.show.documents.title')}
        </Text>
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.booking.show.documents.subtitle', { term })}
        </Text>
      </VStack>
    </HStack>
  )
}
