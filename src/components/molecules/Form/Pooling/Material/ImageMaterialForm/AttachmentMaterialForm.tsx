import { useMutation } from '@apollo/client/react'
import {
  Box,
  HStack,
  Icon,
  IconButton,
  Link,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { FaFilePdf, FaFileWord, FaTrashAlt } from 'react-icons/fa'
import { LuFile } from 'react-icons/lu'
import { toast } from 'react-toastify'

import { FileUploadDropzone, FileUploadRoot } from '@/components/ui/file-upload'
import {
  AdminMaterialDetailDocument,
  CreateMaterialAttachmentDocument,
  DeleteMaterialAttachmentDocument,
  EditMaterialDocument,
  ImagesMaterialForm__MaterialFragment,
} from '@/graphql/api/generated'

const ACCEPTED_MIME_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]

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

type Props = {
  material?: ImagesMaterialForm__MaterialFragment
}

export const AttachmentMaterialForm = ({ material }: Props) => {
  const { t } = useTranslation()

  const refetchQueries =
    material?.id != null
      ? [
          { query: EditMaterialDocument, variables: { id: material.id } },
          {
            query: AdminMaterialDetailDocument,
            variables: { id: material.id },
          },
        ]
      : []

  const [createAttachment, { loading: creating }] = useMutation(
    CreateMaterialAttachmentDocument,
    { refetchQueries }
  )
  const [deleteAttachment] = useMutation(DeleteMaterialAttachmentDocument, {
    refetchQueries,
  })

  const handleFileAccept = useCallback(
    (details: { files: File[] }) => {
      const file = details.files[0]
      if (!file || !material?.id) return

      createAttachment({
        variables: { material: material.id, file },
        onCompleted: () =>
          toast.success(t('toasts:pooling.form.attachments.success')),
        onError: () => toast.error(t('toasts:pooling.form.attachments.error')),
      })
    },
    [createAttachment, material?.id, t]
  )

  const handleDelete = useCallback(
    (attachmentId: string) => {
      deleteAttachment({
        variables: { id: attachmentId },
        onCompleted: () =>
          toast.success(t('toasts:pooling.form.attachments.deleteSuccess')),
        onError: () =>
          toast.error(t('toasts:pooling.form.attachments.deleteError')),
      })
    },
    [deleteAttachment, t]
  )

  const attachments = material?.attachments?.edges ?? []

  return (
    <VStack align="stretch" gap={4}>
      {attachments.length > 0 && (
        <VStack align="stretch" gap={2}>
          {attachments.map((edge) => {
            const node = edge?.node
            if (!node) return null
            const { id, document } = node
            return (
              <HStack
                key={id}
                px={3}
                py={2}
                borderWidth="1px"
                borderRadius="md"
                justify="space-between"
              >
                <HStack gap={2} minW={0}>
                  <Icon color="fg.muted">{getDocumentIcon(document.mime)}</Icon>
                  {document.contentUrl ? (
                    <Link
                      href={document.contentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      truncate
                      fontSize="sm"
                    >
                      {document.originalName ?? id}
                    </Link>
                  ) : (
                    <Text fontSize="sm" truncate>
                      {document.originalName ?? id}
                    </Text>
                  )}
                </HStack>
                <IconButton
                  size="xs"
                  colorPalette="red"
                  variant="ghost"
                  aria-label={t('pooling.form.delete')}
                  onClick={() => handleDelete(id)}
                >
                  <FaTrashAlt />
                </IconButton>
              </HStack>
            )
          })}
        </VStack>
      )}

      <Box>
        <FileUploadRoot
          accept={ACCEPTED_MIME_TYPES}
          onFileAccept={handleFileAccept}
          disabled={creating || !material?.id}
        >
          <FileUploadDropzone
            label={t('pooling.form.attachments.upload')}
            description={t('pooling.form.attachments.formats')}
          />
        </FileUploadRoot>
      </Box>
    </VStack>
  )
}
