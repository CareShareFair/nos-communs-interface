import { Box, chakra, Flex, IconButton, Text } from '@chakra-ui/react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFileText, LuPaperclip, LuSquareCheck } from 'react-icons/lu'

import { Button } from '@/components/ui/button'
import {
  MenuContent,
  MenuItem,
  MenuRoot,
  MenuTrigger,
} from '@/components/ui/menu'

import { ChecklistItemType, type ChecklistType } from '../types'

type Props = {
  checklistType: ChecklistType
  onAdd: (
    label: string,
    description: string,
    itemType: ChecklistItemType,
    required: boolean
  ) => void
  onCancel: () => void
}

const transparentInputCss = {
  border: 'none',
  outline: 'none',
  background: 'transparent',
  width: '100%',
  resize: 'none',
} as const

const ITEM_TYPE_ICONS: Record<ChecklistItemType, React.ReactNode> = {
  [ChecklistItemType.Checkbox]: <LuSquareCheck size={14} />,
  [ChecklistItemType.Text]: <LuFileText size={14} />,
  [ChecklistItemType.File]: <LuPaperclip size={14} />,
}

const ITEM_TYPE_OPTIONS: { type: ChecklistItemType; labelKey: string }[] = [
  {
    type: ChecklistItemType.Checkbox,
    labelKey: 'pooling.form.workflows.checklist.itemType.checkbox',
  },
  {
    type: ChecklistItemType.Text,
    labelKey: 'pooling.form.workflows.checklist.itemType.text',
  },
  {
    type: ChecklistItemType.File,
    labelKey: 'pooling.form.workflows.checklist.itemType.file',
  },
]

export function AddRequirementForm({ checklistType, onAdd, onCancel }: Props) {
  const { t } = useTranslation()
  const [label, setLabel] = useState('')
  const [description, setDescription] = useState('')
  const [itemType, setItemType] = useState<ChecklistItemType>(
    ChecklistItemType.Checkbox
  )
  const [required, setRequired] = useState(true)
  const labelRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    labelRef.current?.focus()
  }, [])

  const handleSubmit = () => {
    if (!label.trim()) return
    onAdd(label.trim(), description.trim(), itemType, required)
    setLabel('')
    setDescription('')
    setItemType(ChecklistItemType.Checkbox)
    setRequired(true)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleSubmit()
    }
    if (e.key === 'Escape') {
      onCancel()
    }
  }

  const typeColorPalette =
    itemType === ChecklistItemType.Text
      ? 'blue'
      : itemType === ChecklistItemType.File
        ? 'teal'
        : undefined

  return (
    <Box
      borderRadius="xl"
      borderWidth="1px"
      borderColor={{ base: 'gray.200', _dark: 'gray.700' }}
      bg={{ base: 'white', _dark: 'gray.900' }}
      overflow="hidden"
    >
      <Flex align="flex-start" px={4} pt={3} pb={1} gap={2}>
        <Box flex={1} minW={0}>
          <chakra.input
            ref={labelRef}
            placeholder={t(
              'pooling.form.workflows.checklist.newLabelPlaceholder'
            )}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={handleKeyDown}
            color="fg"
            _placeholder={{ color: 'fg.muted' }}
            fontSize="sm"
            fontWeight="medium"
            mb={1}
            css={transparentInputCss}
            aria-label={t(
              'pooling.form.workflows.checklist.newLabelPlaceholder'
            )}
          />
          <chakra.textarea
            placeholder={t(
              'pooling.form.workflows.checklist.newDescriptionPlaceholder'
            )}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            color="fg.muted"
            _placeholder={{ color: 'fg.subtle' }}
            fontSize="xs"
            css={transparentInputCss}
          />
        </Box>

        <Flex align="center" gap={2} flexShrink={0}>
          <chakra.button
            type="button"
            onClick={() => setRequired((v) => !v)}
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

          <MenuRoot>
            <Flex align={'center'} gap={2}>
              <Text fontSize="xs" fontWeight="medium">
                {t('pooling.form.workflows.checklist.itemType.label', {
                  typeName: t(
                    ITEM_TYPE_OPTIONS.find((opt) => opt.type === itemType)
                      ?.labelKey || ''
                  ),
                })}
              </Text>
              <MenuTrigger asChild>
                <IconButton
                  type="button"
                  size="xs"
                  variant={
                    itemType !== ChecklistItemType.Checkbox ? 'subtle' : 'ghost'
                  }
                  colorPalette={typeColorPalette}
                  aria-label={t(
                    'pooling.form.workflows.checklist.itemType.selectType'
                  )}
                  flexShrink={0}
                  mt="1px"
                >
                  {ITEM_TYPE_ICONS[itemType]}
                </IconButton>
              </MenuTrigger>
              <MenuContent minW="44">
                {ITEM_TYPE_OPTIONS.map(({ type, labelKey }) => (
                  <MenuItem
                    key={type}
                    value={type}
                    onClick={() => setItemType(type)}
                    fontWeight={itemType === type ? 'semibold' : undefined}
                  >
                    <Flex align="center" gap={2}>
                      {ITEM_TYPE_ICONS[type]}
                      {t(labelKey)}
                    </Flex>
                  </MenuItem>
                ))}
              </MenuContent>
            </Flex>
          </MenuRoot>
        </Flex>
      </Flex>

      <Flex justify="flex-end" gap={2} p={3} pt={2}>
        <Button
          size="sm"
          variant="ghost"
          onClick={onCancel}
          color="fg.muted"
          _hover={{ color: 'fg' }}
          h={8}
        >
          {t('global:cancel')}
        </Button>
        <Button
          size="sm"
          colorPalette="brand"
          onClick={handleSubmit}
          disabled={!label.trim()}
          h={8}
        >
          {t('global:add')}
        </Button>
      </Flex>
    </Box>
  )
}
