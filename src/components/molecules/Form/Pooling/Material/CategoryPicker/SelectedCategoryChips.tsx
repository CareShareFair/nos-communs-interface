import { Box, Flex, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'

import { CloseButton } from '@/components/ui/close-button'

import { CategoryMonogram } from './CategoryMonogram'
import { type CategoryNode } from './categoryTreeUtils'

export const SelectedCategoryChips = ({
  selectedIds,
  labelFor,
  nodesById,
  onRemove,
}: {
  selectedIds: string[]
  labelFor: (id: string) => string | null
  nodesById: Map<string, CategoryNode>
  onRemove: (id: string) => void
}) => {
  const { t } = useTranslation()

  if (selectedIds.length === 0) {
    return (
      <Box
        borderWidth="1px"
        borderStyle="dashed"
        borderColor="border"
        rounded="lg"
        px={3}
        py={2.5}
        w="100%"
      >
        <Text fontSize="sm" color="fg.muted">
          {t('pooling.form.categories.empty')}
        </Text>
      </Box>
    )
  }

  return (
    <Flex wrap="wrap" gap={2.5} w="100%">
      {selectedIds.map((id) => {
        const node = nodesById.get(id)
        const label = labelFor(id) ?? t('pooling.form.categories.unavailable')
        return (
          <Flex
            key={id}
            align="center"
            gap={2}
            ps={1.5}
            pe={1.5}
            py={1.5}
            rounded="full"
            borderWidth="1px"
            borderColor="border"
            bg="bg.subtle"
          >
            <CategoryMonogram
              name={node?.name ?? label}
              seed={node?.slug ?? id}
              size="24px"
              rounded="full"
            />
            <Text fontSize="sm" fontWeight="medium" lineHeight="short">
              {label}
            </Text>
            <CloseButton
              size="2xs"
              rounded="full"
              aria-label={t('pooling.form.categories.actions.remove', {
                name: label,
              })}
              onClick={() => onRemove(id)}
            />
          </Flex>
        )
      })}
    </Flex>
  )
}
