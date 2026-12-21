import { Box, Flex, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuCheck } from 'react-icons/lu'

import { ChecklistItemRow } from '@/components/views/pooling/my/booking/BookingReturnChecklist/ChecklistItemRow'
import { ChecklistItemType } from '@/graphql/api/generated'

export type LocalChecklistItemState = {
  requirementId: string
  label: string
  description?: string | null
  itemType: string
  position: number
  checked: boolean
  textValue: string
  files: File[]
  required: boolean
}

export function isLocalItemCompleted(item: LocalChecklistItemState): boolean {
  if (!item.required) return true
  if (item.itemType === ChecklistItemType.Checkbox) return item.checked
  if (item.itemType === ChecklistItemType.Text)
    return item.textValue.trim().length > 0
  if (item.itemType === ChecklistItemType.File) return item.files.length > 0
  return false
}

type Props = {
  items: LocalChecklistItemState[]
  onChange: (index: number, updated: Partial<LocalChecklistItemState>) => void
}

export function BookingChecklistInlineItems({ items, onChange }: Props) {
  const { t } = useTranslation()

  if (items.length === 0) return null

  const requiredItems = items.filter((i) => i.required)
  const completedRequired = requiredItems.filter(isLocalItemCompleted).length
  const totalRequired = requiredItems.length
  const pct =
    totalRequired > 0
      ? Math.round((completedRequired / totalRequired) * 100)
      : 100

  return (
    <Box mt={5}>
      {totalRequired > 0 && (
        <Box mb={4}>
          <Flex justify="space-between" align="center" mb={1.5}>
            <Text
              fontSize="xs"
              fontWeight="semibold"
              color="fg.muted"
              textTransform="uppercase"
              letterSpacing="wider"
            >
              {t('pooling.booking.checklist.booking.progressTitle')}
            </Text>
            <Flex align="center" gap={1}>
              {pct === 100 && (
                <LuCheck
                  size={12}
                  style={{ color: 'var(--chakra-colors-green-500)' }}
                />
              )}
              <Text
                fontSize="xs"
                fontWeight="medium"
                color={pct === 100 ? 'green.600' : 'orange.500'}
                _dark={{ color: pct === 100 ? 'green.400' : 'orange.400' }}
              >
                {completedRequired}/{totalRequired}
              </Text>
            </Flex>
          </Flex>
          <Box
            h="3px"
            bg={{ base: 'gray.100', _dark: 'gray.700' }}
            borderRadius="full"
            overflow="hidden"
          >
            <Box
              h="100%"
              w={`${pct}%`}
              bg={pct === 100 ? 'green.400' : 'orange.400'}
              borderRadius="full"
              transition="width 0.4s ease, background-color 0.3s ease"
            />
          </Box>
        </Box>
      )}

      <Stack gap={3}>
        {items.map((item, index) => (
          <ChecklistItemRow
            key={item.requirementId}
            mode="local"
            index={index}
            item={{
              id: item.requirementId,
              label: item.label,
              description: item.description,
              position: item.position,
              checkedByBorrower: item.checked,
              validatedByOwner: false,
              itemType: item.itemType,
              required: item.required,
              textValue: item.textValue,
              files: [],
            }}
            localState={{
              checked: item.checked,
              textValue: item.textValue,
              files: item.files,
            }}
            onLocalChange={(updated) => {
              onChange(index, {
                ...(updated.checked !== undefined && {
                  checked: updated.checked,
                }),
                ...(updated.textValue !== undefined && {
                  textValue: updated.textValue,
                }),
                ...(updated.files !== undefined && { files: updated.files }),
              })
            }}
          />
        ))}
      </Stack>
    </Box>
  )
}
