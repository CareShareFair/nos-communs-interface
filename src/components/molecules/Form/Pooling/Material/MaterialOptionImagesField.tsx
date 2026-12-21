import { useMutation } from '@apollo/client/react'
import { Box, SimpleGrid } from '@chakra-ui/react'
import Compressor from 'compressorjs'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import { v4 as uuidv4 } from 'uuid'

import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import {
  CreateMaterialOptionImageItemDocument,
  DeleteMaterialOptionImageItemDocument,
  UpdateMaterialOptionImageItemDocument,
} from '@/graphql/api/generated'

export type MaterialOptionImageNode = {
  id: string
  contentUrl?: string | null
  originalContentUrl?: string | null
  legend?: string | null
  alt?: string | null
}

/** Compressed file ready to upload after the option is created. */
export type PendingMaterialOptionImage = {
  clientKey: string
  file: File
  previewUrl: string
}

type Props = {
  /** `null` while creating; files stay draft until parent save. */
  materialOptionId: string | null
  images: MaterialOptionImageNode[]
  pendingImages: PendingMaterialOptionImage[]
  onPendingImagesChange: (next: PendingMaterialOptionImage[]) => void
  onUpdated: () => void
}

export const MaterialOptionImagesField = ({
  materialOptionId,
  images,
  pendingImages,
  onPendingImagesChange,
  onUpdated,
}: Props) => {
  const { t } = useTranslation()
  const isPersisted = materialOptionId != null

  const [deleteImage] = useMutation(DeleteMaterialOptionImageItemDocument, {
    onCompleted: () => onUpdated(),
  })
  const [createMaterialOptionImage] = useMutation(
    CreateMaterialOptionImageItemDocument,
    {
      onCompleted: () => onUpdated(),
    }
  )
  const [updateMaterialOptionImage] = useMutation(
    UpdateMaterialOptionImageItemDocument,
    {
      onCompleted: () => onUpdated(),
    }
  )

  const removePending = useCallback(
    (clientKey: string) => {
      const item = pendingImages.find((p) => p.clientKey === clientKey)
      if (item) {
        URL.revokeObjectURL(item.previewUrl)
      }
      onPendingImagesChange(
        pendingImages.filter((p) => p.clientKey !== clientKey)
      )
    },
    [onPendingImagesChange, pendingImages]
  )

  const handlePersistedFileChange = useCallback(
    (
      file: File,
      options?: {
        closeModal?: () => void
        materialOptionImageId?: string
        metadata?: { legend?: string; alt?: string }
      }
    ) => {
      const { closeModal, materialOptionImageId, metadata } = options ?? {}
      if (materialOptionId == null) {
        return
      }
      new Compressor(file, {
        quality: 0.8,
        success(result) {
          const onDone = () => {
            toast.success(t('toasts:pooling.form.images.success'))
            closeModal?.()
          }
          const onErr = () => {
            toast.error(t('toasts:pooling.form.images.error'))
            closeModal?.()
          }
          if (materialOptionImageId) {
            void updateMaterialOptionImage({
              variables: {
                id: materialOptionImageId,
                dimensions: [0, 0],
                imageName: file.name,
                size: result.size,
                file: result,
                legend: metadata?.legend,
              },
              onCompleted: onDone,
              onError: onErr,
            })
          } else {
            void createMaterialOptionImage({
              variables: {
                materialOption: materialOptionId,
                dimensions: [0, 0],
                imageName: file.name,
                size: result.size,
                file: result,
                legend: metadata?.legend,
              },
              onCompleted: onDone,
              onError: onErr,
            })
          }
        },
        error: () => {
          toast.error(t('toasts:pooling.form.images.error'))
          closeModal?.()
        },
      })
    },
    [createMaterialOptionImage, materialOptionId, t, updateMaterialOptionImage]
  )

  const addDraftFileChange = useCallback(
    (file: File, closeModal?: () => void) => {
      new Compressor(file, {
        quality: 0.8,
        success(result) {
          const previewUrl = URL.createObjectURL(result)
          const clientKey = uuidv4()
          onPendingImagesChange([
            ...pendingImages,
            { clientKey, file: result as File, previewUrl },
          ])
          closeModal?.()
        },
        error: () => {
          toast.error(t('toasts:pooling.form.images.error'))
          closeModal?.()
        },
      })
    },
    [onPendingImagesChange, pendingImages, t]
  )

  const replaceDraftFileChange = useCallback(
    (clientKey: string, file: File, closeModal?: () => void) => {
      new Compressor(file, {
        quality: 0.8,
        success(result) {
          const previewUrl = URL.createObjectURL(result)
          onPendingImagesChange(
            pendingImages.map((p) => {
              if (p.clientKey !== clientKey) {
                return p
              }
              URL.revokeObjectURL(p.previewUrl)
              return {
                clientKey,
                file: result as File,
                previewUrl,
              }
            })
          )
          closeModal?.()
        },
        error: () => {
          toast.error(t('toasts:pooling.form.images.error'))
          closeModal?.()
        },
      })
    },
    [onPendingImagesChange, pendingImages, t]
  )

  return (
    <Box>
      <SimpleGrid columns={{ base: 3, sm: 5 }} gap={4}>
        {isPersisted
          ? images.map((img) => (
              <Box key={img.id}>
                <ImageDropzoneForm
                  directFileUpload
                  preview={img.originalContentUrl ?? img.contentUrl ?? false}
                  legend={img.legend ?? undefined}
                  alt={img.alt ?? undefined}
                  onDelete={() =>
                    void deleteImage({ variables: { id: img.id } })
                  }
                  onFileChange={(file, closeModal, metadata) =>
                    handlePersistedFileChange(file, {
                      closeModal,
                      materialOptionImageId: img.id,
                      metadata,
                    })
                  }
                />
              </Box>
            ))
          : pendingImages.map((p) => (
              <Box key={p.clientKey}>
                <ImageDropzoneForm
                  directFileUpload
                  preview={p.previewUrl}
                  onDelete={() => removePending(p.clientKey)}
                  onFileChange={(file, closeModal) =>
                    replaceDraftFileChange(p.clientKey, file, closeModal)
                  }
                />
              </Box>
            ))}
      </SimpleGrid>
      <Box mt={4}>
        <ImageDropzoneForm
          directFileUpload
          compactDropzone
          onFileChange={(file, closeModal, metadata) =>
            isPersisted
              ? handlePersistedFileChange(file, { closeModal, metadata })
              : addDraftFileChange(file, closeModal)
          }
        />
      </Box>
    </Box>
  )
}
