import { Box, chakra, Flex } from '@chakra-ui/react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useFormContext, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import {
  LuChevronDown,
  LuChevronUp,
  LuFileText,
  LuPaperclip,
  LuTrash2,
} from 'react-icons/lu'

import { Button } from '@/components/ui/button'

import { ChecklistItemType, type EditMaterialFormFormValues } from '../types'

type Props = {
  id: string
  index: number
  isFirst: boolean
  isLast: boolean
  onMoveUp: () => void
  onMoveDown: () => void
  onRemove: () => void
}

const transparentInputCss = {
  border: 'none',
  outline: 'none',
  background: 'transparent',
  width: '100%',
} as const

export function RequirementRow({
  id,
  index,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onRemove,
}: Props) {
  const { t } = useTranslation()
  const { register, control, setValue } =
    useFormContext<EditMaterialFormFormValues>()

  const description = useWatch({
    control,
    name: `checklistRequirements.${index}.description`,
    defaultValue: '',
  })

  const itemType = useWatch({
    control,
    name: `checklistRequirements.${index}.itemType`,
  })

  const required = useWatch({
    control,
    name: `checklistRequirements.${index}.required`,
    defaultValue: true,
  })

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  const itemTypeIcon =
    itemType === ChecklistItemType.Text ? (
      <LuFileText size={10} />
    ) : itemType === ChecklistItemType.File ? (
      <LuPaperclip size={10} />
    ) : null

  return (
    <Box
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
        zIndex: isDragging ? 1 : undefined,
      }}
    >
      <input type="hidden" {...register(`checklistRequirements.${index}.id`)} />
      <input
        type="hidden"
        {...register(`checklistRequirements.${index}.checklistType`)}
      />
      <input
        type="hidden"
        {...register(`checklistRequirements.${index}.itemType`)}
      />
      <input
        type="hidden"
        value={index}
        {...register(`checklistRequirements.${index}.position`, {
          valueAsNumber: true,
        })}
      />

      <Flex
        align="flex-start"
        gap={3}
        px={4}
        py={3}
        bg={{ base: 'white', _dark: 'gray.800' }}
        borderRadius="xl"
        borderWidth="1px"
        borderColor={{ base: 'gray.200', _dark: 'gray.700' }}
        role="group"
      >
        {/* Drag handle with optional type icon */}
        <Box position="relative" flexShrink={0}>
          <chakra.button
            {...(attributes as object)}
            {...(listeners as object)}
            type="button"
            w={4}
            h={4}
            mt="3px"
            borderRadius="sm"
            borderWidth="1.5px"
            borderColor={{ base: 'gray.300', _dark: 'gray.500' }}
            cursor={isDragging ? 'grabbing' : 'grab'}
            aria-label={t('pooling.form.workflows.checklist.dragHandle')}
            _hover={{ borderColor: 'orange.400' }}
            display="block"
          />
          {itemTypeIcon && (
            <Box
              position="absolute"
              bottom="-4px"
              right="-6px"
              color="fg.muted"
            >
              {itemTypeIcon}
            </Box>
          )}
        </Box>

        {/* Label + description */}
        <Box flex={1} minW={0}>
          <chakra.input
            placeholder={t('pooling.form.workflows.checklist.labelPlaceholder')}
            color="fg"
            _placeholder={{ color: 'fg.muted' }}
            fontSize="sm"
            fontWeight="medium"
            css={transparentInputCss}
            {...register(`checklistRequirements.${index}.label`, {
              required: true,
            })}
          />

          {description && (
            <chakra.input
              placeholder=""
              color="fg.muted"
              _placeholder={{ color: 'fg.subtle' }}
              fontSize="xs"
              mt={0.5}
              css={transparentInputCss}
              {...register(`checklistRequirements.${index}.description`)}
            />
          )}
        </Box>

        {/* Required toggle + move + delete buttons */}
        <Flex gap={1.5} flexShrink={0} align="center" mt="-1px">
          <chakra.button
            type="button"
            onClick={() =>
              // Nos Communs (lot B) : compte comme une modification (garde de sortie, brouillon).
              setValue(`checklistRequirements.${index}.required`, !required, {
                shouldDirty: true,
              })
            }
            fontSize="xs"
            fontWeight="medium"
            px={1.5}
            py={0.5}
            borderRadius="md"
            borderWidth="1px"
            cursor="pointer"
            color={required ? 'orange.500' : 'fg.muted'}
            borderColor={required ? 'orange.300' : 'gray.300'}
            bg={required ? 'orange.50' : 'transparent'}
            _dark={{
              borderColor: required ? 'orange.600' : 'gray.600',
              bg: required ? 'orange.950' : 'transparent',
            }}
            lineHeight="1.4"
          >
            {required
              ? t('pooling.form.workflows.checklist.required')
              : t('pooling.form.workflows.checklist.optional')}
          </chakra.button>

          <Flex gap={0.5}>
            <Button
              as="button"
              type="button"
              size="xs"
              variant="ghost"
              aria-label={t('pooling.form.workflows.checklist.moveUp')}
              onClick={onMoveUp}
              disabled={isFirst}
              p={1}
              minW={6}
              h={6}
              borderRadius="md"
            >
              <LuChevronUp size={13} />
            </Button>
            <Button
              as="button"
              type="button"
              size="xs"
              variant="ghost"
              aria-label={t('pooling.form.workflows.checklist.moveDown')}
              onClick={onMoveDown}
              disabled={isLast}
              p={1}
              minW={6}
              h={6}
              borderRadius="md"
            >
              <LuChevronDown size={13} />
            </Button>
            <Button
              as="button"
              type="button"
              size="xs"
              variant="ghost"
              colorPalette="red"
              aria-label={t('pooling.form.workflows.checklist.deleteItem')}
              onClick={onRemove}
              p={1}
              minW={6}
              h={6}
              borderRadius="md"
            >
              <LuTrash2 size={13} />
            </Button>
          </Flex>
        </Flex>
      </Flex>
    </Box>
  )
}
