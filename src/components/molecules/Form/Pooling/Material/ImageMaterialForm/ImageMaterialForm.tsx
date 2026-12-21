import { useMutation } from '@apollo/client/react'
import { Box, Flex, SimpleGrid, Text } from '@chakra-ui/react'
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
} from '@dnd-kit/sortable'
import Compressor from 'compressorjs'
import { useCallback, useMemo, useState } from 'react'
import { useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'

import { ImageDropzoneForm } from '@/components/atoms/Form/ImageDropzoneForm'
import {
  AdminMaterialDetailDocument,
  CreateMaterialImageDocument,
  DeleteMaterialImageDocument,
  EditMaterialDocument,
  ReorderMaterialImagesDocument,
  UpdateMaterialImageDocument,
  UpdateMaterialInput,
} from '@/graphql/api/generated'

import { imageValueIds } from '../InstancesMaterialForm/variants/variantImagesUtils'
import { variantAxesToDrafts } from '../InstancesMaterialForm/variants/variantsFormUtils'
import { ImageMaterialFormProps } from '../types'
import { ImageVariantMenu } from './ImageVariantMenu'
import { SortableImageTile } from './SortableImageTile'

export const ImageMaterialForm = ({ material }: ImageMaterialFormProps) => {
  const { register } = useFormContext<UpdateMaterialInput>()
  const { t } = useTranslation()

  const refetchMaterialDetailQueries =
    material?.id != null
      ? [
          { query: EditMaterialDocument, variables: { id: material.id } },
          {
            query: AdminMaterialDetailDocument,
            variables: { id: material.id },
          },
        ]
      : []

  const [deleteImage] = useMutation(DeleteMaterialImageDocument, {
    refetchQueries: refetchMaterialDetailQueries,
  })
  const [createMaterialImage] = useMutation(CreateMaterialImageDocument)
  const [updateMaterialImage] = useMutation(UpdateMaterialImageDocument)
  const [reorderMaterialImages] = useMutation(ReorderMaterialImagesDocument)

  const images = useMemo(
    () =>
      (material?.images?.edges ?? [])
        .map((edge) => edge?.node)
        .filter((node): node is NonNullable<typeof node> => !!node)
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
    [material?.images?.edges]
  )
  // Optimistic order while the mutation is in flight; null follows the server.
  const [pendingOrder, setPendingOrder] = useState<string[] | null>(null)
  const orderedImages = useMemo(() => {
    if (!pendingOrder) return images
    const rank = new Map(pendingOrder.map((id, index) => [id, index]))
    return [...images].sort(
      (a, b) =>
        (rank.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
        (rank.get(b.id) ?? Number.MAX_SAFE_INTEGER)
    )
  }, [images, pendingOrder])

  const savedAxes = useMemo(
    () =>
      variantAxesToDrafts(material?.variantAxes).filter(
        (axis) => axis.axisId && axis.values.length > 0
      ),
    [material?.variantAxes]
  )

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!material?.id || !over || active.id === over.id) return
    const ids = orderedImages.map((image) => image.id)
    const nextOrder = arrayMove(
      ids,
      ids.indexOf(String(active.id)),
      ids.indexOf(String(over.id))
    )
    setPendingOrder(nextOrder)
    reorderMaterialImages({
      variables: { id: material.id, imageIds: nextOrder },
      onError: () => toast.error(t('toasts:pooling.form.images.reorder.error')),
    }).finally(() => setPendingOrder(null))
  }

  const handleFileChange = useCallback(
    (
      file: File,
      options?: {
        closeModal?: () => void
        materialImageId?: string
        metadata?: { legend?: string; alt?: string }
      }
    ) => {
      const { closeModal, materialImageId, metadata } = options ?? {}
      new Compressor(file, {
        quality: 0.8,
        success(result) {
          if (!material?.id) {
            return
          }
          const onDone = () => {
            toast.success(t('toasts:pooling.form.images.success'))
            closeModal?.()
          }
          const onErr = () => {
            toast.error(t('toasts:pooling.form.images.error'))
            closeModal?.()
          }
          if (materialImageId) {
            updateMaterialImage({
              variables: {
                id: materialImageId,
                dimensions: [0, 0],
                imageName: file.name,
                size: result.size,
                file: result,
                legend: metadata?.legend,
                alt: metadata?.alt,
              },
              onCompleted: onDone,
              onError: onErr,
            })
          } else {
            createMaterialImage({
              variables: {
                material: material.id,
                dimensions: [0, 0],
                imageName: file.name,
                size: result.size,
                file: result,
                legend: metadata?.legend,
                alt: metadata?.alt,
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
    [createMaterialImage, material?.id, t, updateMaterialImage]
  )

  return (
    <Flex direction="column" gap={5}>
      {/* Nos Communs : encart « une image vaut mille mots » et ses 6 vignettes retirés ;
          seuls les formats acceptés restent indiqués. */}
      {(!material || !material.images?.edges?.length) && (
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.form.images.empty.title')}
        </Text>
      )}
      {orderedImages.length > 1 && (
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.form.images.reorder.hint')}
        </Text>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={orderedImages.map((image) => image.id)}
          strategy={rectSortingStrategy}
        >
          <SimpleGrid
            columns={{ base: 2, sm: 3, md: 5 }}
            gap={{ base: 4, md: 10 }}
          >
            {orderedImages.map((image, index) => {
              const { id, contentUrl, originalContentUrl, legend, alt } = image
              return (
                <SortableImageTile
                  key={`material-image-${id}`}
                  id={id}
                  isCover={index === 0}
                >
                  <ImageDropzoneForm
                    preview={originalContentUrl ?? contentUrl}
                    legend={legend ?? undefined}
                    alt={alt ?? undefined}
                    register={register('images')}
                    onDelete={() => deleteImage({ variables: { id } })}
                    onFileChange={(file, closeModal, metadata) =>
                      handleFileChange(file, {
                        closeModal,
                        materialImageId: id,
                        metadata,
                      })
                    }
                  />
                  {savedAxes.length > 0 && (
                    <ImageVariantMenu
                      imageId={id}
                      axes={savedAxes}
                      valueIds={imageValueIds(image)}
                    />
                  )}
                </SortableImageTile>
              )
            })}
          </SimpleGrid>
        </SortableContext>
      </DndContext>
      <Box>
        <ImageDropzoneForm
          register={register('images')}
          onFileChange={(file, closeModal, metadata) =>
            handleFileChange(file, { closeModal, metadata })
          }
        />
      </Box>
    </Flex>
  )
}
