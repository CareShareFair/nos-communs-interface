import { Flex, HStack, IconButton, Link, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaShieldAlt } from 'react-icons/fa'
import { LuCheck, LuDownload } from 'react-icons/lu'

type InsuranceCertificateRowProps = {
  downloadUrl: string
  fileName: string | null
}

export function InsuranceCertificateRow({
  downloadUrl,
  fileName,
}: InsuranceCertificateRowProps) {
  const { t } = useTranslation()

  return (
    <HStack
      justify="space-between"
      align="center"
      p={4}
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="2xl"
      bg="bg.panel"
    >
      <HStack gap={4}>
        <Flex
          w={10}
          h={10}
          borderRadius="xl"
          bg="green.500/20"
          color="green.500"
          _light={{ bg: 'green.50', color: 'green.600' }}
          align="center"
          justify="center"
          flexShrink={0}
        >
          <FaShieldAlt size={16} />
        </Flex>
        <VStack align="start" gap={0}>
          <Text fontWeight="semibold" fontSize="md">
            {t('pooling.booking.show.documents.insuranceCertificate')}
          </Text>
          <HStack gap={1} fontSize="sm">
            <Text color="green.500" display="flex">
              <LuCheck size={14} />
            </Text>
            <Text color="fg.muted">
              {fileName
                ? fileName
                : t('pooling.booking.show.documents.validated', {
                    defaultValue: 'Validé',
                  })}
            </Text>
          </HStack>
        </VStack>
      </HStack>
      <IconButton size="sm" asChild variant="outline" borderRadius="xl">
        <Link href={downloadUrl} target="_blank" rel="noopener noreferrer">
          <LuDownload />
        </Link>
      </IconButton>
    </HStack>
  )
}
