import { Box, Input, Spinner, Text, VStack } from '@chakra-ui/react'
import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'

import { CloseButton } from '@/components/ui/close-button'
import { InputGroup } from '@/components/ui/input-group'
import { useCategoryDescriptions } from '@/nosCommuns/categoryDescriptions'

import { CategoryDrillDown } from './CategoryDrillDown'
import { CategorySearchResults } from './CategorySearchResults'
import { CategorySuggestions } from './CategorySuggestions'
import { type CategoryNode } from './categoryTreeUtils'
import { SelectedCategoryChips } from './SelectedCategoryChips'
import { useCategoryPicker } from './useCategoryPicker'
import { useCategorySuggestions } from './useCategorySuggestions'

/**
 * Multi-category selector (COM-171): chips + instant accent-insensitive search
 * + name-based suggestions + guided drill-down navigation of the whole tree.
 */
export const CategoryPicker = () => {
  const { t } = useTranslation()
  const {
    loading,
    error,
    selectedIds,
    toggleCategory,
    removeCategory,
    applySuggestion,
    labelFor,
    nodesById,
    searchInput,
    setSearchInput,
    isSearching,
    searchResults,
    searchTotal,
    drillRows,
    breadcrumb,
    drillInto,
    goToCrumb,
  } = useCategoryPicker()
  // Nos Communs : descriptions des catégories pour l'info-bulle « ? »
  const descriptions = useCategoryDescriptions()

  // Stable reference so the suggestions memo doesn't recompute on every render
  const getPathText = useCallback(
    (node: CategoryNode) =>
      labelFor(node.id) ??
      [node.parent?.name, node.name].filter(Boolean).join(' '),
    [labelFor]
  )

  const { suggestions, materialName } = useCategorySuggestions({
    selectedIds,
    enabled: !isSearching,
    getPathText,
  })

  if (loading) {
    return (
      <Box py={4}>
        <Spinner size="sm" />
      </Box>
    )
  }

  if (error) {
    return (
      <Text fontSize="sm" color="fg.error">
        {t('global:error')}
      </Text>
    )
  }

  return (
    <VStack align="stretch" gap={3} w="100%">
      <SelectedCategoryChips
        selectedIds={selectedIds}
        labelFor={labelFor}
        nodesById={nodesById}
        onRemove={removeCategory}
      />
      <InputGroup
        w="100%"
        startElement={<LuSearch />}
        endElement={
          isSearching ? (
            <CloseButton
              size="xs"
              aria-label={t('pooling.form.categories.search.clear')}
              onClick={() => setSearchInput('')}
            />
          ) : undefined
        }
      >
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder={t('pooling.form.categories.search.placeholder')}
          onKeyDownCapture={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              event.stopPropagation()
            }
          }}
        />
      </InputGroup>
      {isSearching ? (
        <CategorySearchResults
          results={searchResults}
          total={searchTotal}
          query={searchInput}
          selectedIds={selectedIds}
          onToggle={toggleCategory}
          descriptions={descriptions}
        />
      ) : (
        <>
          <CategorySuggestions
            suggestions={suggestions}
            materialName={materialName}
            labelFor={labelFor}
            onApply={applySuggestion}
          />
          <CategoryDrillDown
            breadcrumb={breadcrumb}
            rows={drillRows}
            selectedIds={selectedIds}
            onDrillInto={drillInto}
            onGoToCrumb={goToCrumb}
            onToggle={toggleCategory}
            descriptions={descriptions}
          />
        </>
      )}
    </VStack>
  )
}
