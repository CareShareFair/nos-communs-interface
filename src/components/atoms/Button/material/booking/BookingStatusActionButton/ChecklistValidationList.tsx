import { Box, Flex, Stack, Text } from '@chakra-ui/react'
import { LuCheck, LuCheckCheck } from 'react-icons/lu'

export type ChecklistItem = {
  id: string
  label: string
  description?: string | null
  position: number
  checkedByBorrower: boolean
  validatedByOwner: boolean
  checklistType?: string | null
}

type Props = {
  items: ChecklistItem[]
  onToggle: (item: ChecklistItem) => void
}

export function ChecklistValidationList({ items, onToggle }: Props) {
  return (
    <Stack gap={2}>
      {items.map((item) => (
        <Flex
          key={item.id}
          align="center"
          gap={3}
          p={3}
          borderRadius="lg"
          borderWidth="1px"
          borderColor={
            item.validatedByOwner
              ? 'green.200'
              : item.checkedByBorrower
                ? 'brand.200'
                : 'gray.200'
          }
          bg={
            item.validatedByOwner
              ? 'green.50'
              : item.checkedByBorrower
                ? 'brand.50'
                : 'transparent'
          }
        >
          <Box
            as="button"
            onClick={() => onToggle(item)}
            color={
              item.validatedByOwner
                ? 'green.500'
                : item.checkedByBorrower
                  ? 'brand.500'
                  : 'fg.subtle'
            }
            flexShrink={0}
            aria-label={item.label}
          >
            {item.validatedByOwner ? (
              <LuCheckCheck size={18} />
            ) : (
              <LuCheck size={18} opacity={item.checkedByBorrower ? 1 : 0.3} />
            )}
          </Box>
          <Box flex={1}>
            <Text fontSize="sm" fontWeight="medium">
              {item.label}
            </Text>
            {item.description && (
              <Text fontSize="xs" color="fg.muted">
                {item.description}
              </Text>
            )}
          </Box>
        </Flex>
      ))}
    </Stack>
  )
}
