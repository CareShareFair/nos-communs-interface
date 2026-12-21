import { Flex, HStack, Icon, Link, Text, VStack } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { FaFilePdf, FaFileWord } from 'react-icons/fa'
import { LuFile } from 'react-icons/lu'

type Attachment = {
  id: string
  document: {
    id: string
    contentUrl?: string | null
    originalName?: string | null
    mime?: string | null
    size?: number | null
  }
}

type Props = {
  attachments?: {
    edges?: Array<{ node?: Attachment | null } | null> | null
  } | null
}

function getDocumentIcon(mime?: string | null) {
  if (mime === 'application/pdf') return <FaFilePdf />
  if (
    mime === 'application/msword' ||
    mime ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  )
    return <FaFileWord />
  return <LuFile />
}

export const MaterialAttachmentsSection = ({ attachments }: Props) => {
  const { t } = useTranslation()

  const edges = attachments?.edges ?? []
  if (edges.length === 0) return null

  return (
    <Flex direction="column" gap={3}>
      <Text fontWeight="semibold">{t('pooling.form.attachments.title')}</Text>
      <VStack align="stretch" gap={2}>
        {edges.map((edge) => {
          const node = edge?.node
          if (!node) return null
          const { id, document } = node
          return (
            <HStack key={id} gap={2} minW={0}>
              <Icon color="fg.muted" flexShrink={0}>
                {getDocumentIcon(document.mime)}
              </Icon>
              {document.contentUrl ? (
                <Link
                  href={document.contentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  fontSize="sm"
                  truncate
                >
                  {document.originalName ?? id}
                </Link>
              ) : (
                <Text fontSize="sm" truncate>
                  {document.originalName ?? id}
                </Text>
              )}
            </HStack>
          )
        })}
      </VStack>
    </Flex>
  )
}
