import { Badge, Box, Float, IconButton } from '@chakra-ui/react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { LuGripVertical } from 'react-icons/lu'

type Props = {
  id: string
  isCover: boolean
  children: ReactNode
}

/**
 * Gallery tile that can be dragged by its handle only, so clicks on the image
 * still open the crop / legend dialog of the dropzone underneath.
 */
export function SortableImageTile({ id, isCover, children }: Props) {
  const { t } = useTranslation()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  return (
    <Box
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 2 : undefined,
      }}
    >
      <Box position="relative" display="inline-block">
        {children}
        <Float placement="bottom-end" offset={2}>
          <IconButton
            ref={setActivatorNodeRef}
            size="2xs"
            rounded="full"
            variant="surface"
            cursor={isDragging ? 'grabbing' : 'grab'}
            aria-label={t('pooling.form.images.reorder.handle')}
            {...attributes}
            {...listeners}
          >
            <LuGripVertical />
          </IconButton>
        </Float>
      </Box>
      {isCover && (
        <Box mt={1}>
          <Badge colorPalette="brand" variant="solid" size="sm">
            {t('pooling.form.images.cover')}
          </Badge>
        </Box>
      )}
    </Box>
  )
}
