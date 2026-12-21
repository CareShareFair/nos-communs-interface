import { Box, chakra, Flex, Grid, Image, Stack, Text } from '@chakra-ui/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFile, LuPaperclip } from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import type { ChecklistItemFile } from './ChecklistItemRow.types'

type Props = {
  isLocalMode: boolean
  canCheck: boolean
  isValidated: boolean
  localFiles: File[]
  existingPersistedFiles: ChecklistItemFile[]
  maxAdditionalFiles: number
  onLocalFileRemove: (index: number) => void
  onFilesSelected: (files: File[]) => void
}

export function ChecklistItemActionsFile({
  isLocalMode,
  canCheck,
  isValidated,
  localFiles,
  existingPersistedFiles,
  maxAdditionalFiles,
  onLocalFileRemove,
  onFilesSelected,
}: Props) {
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const showBox =
    existingPersistedFiles.length > 0 || localFiles.length > 0 || canCheck

  if (!showBox) return null

  return (
    <Box mt={2}>
      {isLocalMode && localFiles.length > 0 && (
        <Stack gap={1} mb={2}>
          {localFiles.map((file, fi) => (
            <Flex
              key={`${file.name}-${fi}`}
              align="center"
              gap={1.5}
              fontSize="xs"
              color="fg.muted"
            >
              <LuPaperclip size={12} />
              <Text truncate flex={1}>
                {file.name}
              </Text>
              <chakra.button
                type="button"
                onClick={() => onLocalFileRemove(fi)}
                display="inline-flex"
                color="fg.subtle"
                cursor="pointer"
                _hover={{ color: 'fg' }}
              >
                ×
              </chakra.button>
            </Flex>
          ))}
        </Stack>
      )}

      {!isLocalMode && existingPersistedFiles.length > 0 && (
        <>
          <Grid
            templateColumns="repeat(auto-fill, minmax(64px, 1fr))"
            gap={2}
            mb={2}
          >
            {existingPersistedFiles
              .filter((f) => f.mime?.startsWith('image/'))
              .map((file) => (
                <Image
                  key={file.id}
                  src={file.contentUrl ?? ''}
                  alt={file.originalName ?? ''}
                  boxSize="64px"
                  objectFit="cover"
                  borderRadius="md"
                  borderWidth="1px"
                  borderColor={{ base: 'gray.200', _dark: 'gray.600' }}
                  opacity={{ base: 1, _dark: 0.85 }}
                />
              ))}
          </Grid>
          {existingPersistedFiles
            .filter((f) => !f.mime?.startsWith('image/'))
            .map((file) => (
              <Flex
                key={file.id}
                align="center"
                gap={1.5}
                py={1}
                fontSize="xs"
                color="fg.muted"
              >
                <Box flexShrink={0} color="fg.muted">
                  <LuFile size={13} />
                </Box>
                <Text truncate>{file.originalName ?? 'Fichier'}</Text>
              </Flex>
            ))}
        </>
      )}

      {canCheck &&
        (!isLocalMode ? !isValidated : true) &&
        maxAdditionalFiles > 0 && (
          <>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? []).slice(
                  0,
                  maxAdditionalFiles
                )
                onFilesSelected(picked)
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
            />
            <Button
              size="sm"
              variant="outline"
              colorPalette="gray"
              onClick={() => fileInputRef.current?.click()}
            >
              <LuPaperclip size={14} />
              {(isLocalMode ? localFiles : existingPersistedFiles).length > 0
                ? t('pooling.booking.checklist.fileItem.addMore')
                : t('pooling.booking.checklist.fileItem.upload')}
            </Button>
          </>
        )}
    </Box>
  )
}
