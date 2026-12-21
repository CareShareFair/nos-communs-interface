import { Box, Field, Input, List, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { AdminFilterDrawer } from '../Common/AdminFilterDrawer'

export type SearchCategoryItem = {
  id: string
  name: string
  parent?: { name: string } | null
}

type Props = {
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
  searchInput: string
  setSearchInput: (value: string) => void
  searchResults: SearchCategoryItem[]
  searchLoading: boolean
  onSearchSelect: (categoryId: string) => void
}

export const AdminCategoryFiltersDrawer = ({
  isOpen,
  onClose,
  onToggle,
  searchInput,
  setSearchInput,
  searchResults,
  searchLoading,
  onSearchSelect,
}: Props) => {
  const { t } = useTranslation()

  const handleSelect = (categoryId: string) => {
    onSearchSelect(categoryId)
    onClose()
  }

  const handleReset = () => {
    setSearchInput('')
  }

  return (
    <AdminFilterDrawer
      title={t('admin:categories.search.drawerTitle')}
      isOpen={isOpen}
      onClose={onClose}
      onReset={handleReset}
      onToggle={onToggle}
      resetLabel={t('admin:actions.clear')}
    >
      <Field.Root>
        <Field.Label>{t('admin:categories.search.placeholder')}</Field.Label>
        <Input
          placeholder={t('admin:categories.search.placeholder')}
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          variant="outline"
        />
      </Field.Root>

      <Box mt="2" maxH="320px" overflowY="auto">
        {searchLoading ? (
          <Box p="3">
            <Text fontSize="sm" color="fg.muted">
              {t('admin:categories.search.loading')}
            </Text>
          </Box>
        ) : searchResults.length === 0 && searchInput.trim() !== '' ? (
          <Box p="3">
            <Text fontSize="sm" color="fg.muted">
              {t('admin:categories.search.noResults')}
            </Text>
          </Box>
        ) : (
          <List.Root>
            {searchResults.map((node) => (
              <List.Item
                key={node.id}
                cursor="pointer"
                px="3"
                py="2"
                _hover={{ bg: 'bg.muted' }}
                onClick={() => handleSelect(node.id)}
              >
                <Text fontWeight="medium">{node.name}</Text>
                {node.parent != null && (
                  <Text fontSize="xs" color="fg.muted">
                    {node.parent.name}
                  </Text>
                )}
              </List.Item>
            ))}
          </List.Root>
        )}
      </Box>
    </AdminFilterDrawer>
  )
}
