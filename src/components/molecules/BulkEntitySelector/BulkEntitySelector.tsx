import {
  Alert,
  Box,
  HStack,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { Pagination } from '@/components/ui/pagination'
import { PageInfo } from '@/types'

type BulkEntitySelectorRenderAvailableItemProps = {
  isSelected: boolean
  onToggle: () => void
}

type BulkEntitySelectorRenderSelectedItemProps = {
  onRemove: () => void
}

type BulkEntitySelectorProps<T> = {
  availableItems: T[]
  selectedItems: T[]
  getItemId: (item: T) => string
  isItemSelected: (item: T) => boolean
  onToggleItem: (item: T) => void
  onAddAllVisible: () => void
  onRemoveItem: (item: T) => void
  onClearSelected: () => void
  renderAvailableItem: (
    item: T,
    props: BulkEntitySelectorRenderAvailableItemProps
  ) => React.ReactNode
  renderSelectedItem: (
    item: T,
    props: BulkEntitySelectorRenderSelectedItemProps
  ) => React.ReactNode
  searchValue: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  isLoading?: boolean
  availablePageInfo?: PageInfo
  availableTotalCount?: number
  pageSize?: number
  onNextPage?: (pageInfo: PageInfo) => void
  onPreviousPage?: (pageInfo: PageInfo) => void
  onPageSizeChange?: (pageSize: number) => void
  pageSizeOptions?: number[]
  error?: string | null
  availableTitle?: string
  selectedTitle?: string
  addAllVisibleLabel?: string
  clearSelectedLabel?: string
  emptyAvailableLabel?: string
  emptySelectedLabel?: string
}

export const BulkEntitySelector = <T,>({
  availableItems,
  selectedItems,
  getItemId,
  isItemSelected,
  onToggleItem,
  onAddAllVisible,
  onRemoveItem,
  onClearSelected,
  renderAvailableItem,
  renderSelectedItem,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  isLoading,
  availablePageInfo,
  availableTotalCount = 0,
  pageSize = 20,
  onNextPage,
  onPreviousPage,
  onPageSizeChange,
  pageSizeOptions,
  error,
  availableTitle,
  selectedTitle,
  addAllVisibleLabel,
  clearSelectedLabel,
  emptyAvailableLabel,
  emptySelectedLabel,
}: BulkEntitySelectorProps<T>) => {
  const { t } = useTranslation()

  return (
    <Stack gap="4">
      <HStack justify="space-between" align="center" wrap="wrap">
        <Input
          maxW={{ base: 'full', md: 'sm' }}
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          aria-label={searchPlaceholder || t('global:search')}
          placeholder={searchPlaceholder || t('global:search')}
        />
        <HStack>
          <Button variant="outline" onClick={onAddAllVisible}>
            {addAllVisibleLabel ||
              t('admin:networks.bulkSelector.addAllVisible')}
          </Button>
          <Button
            variant="ghost"
            onClick={onClearSelected}
            disabled={selectedItems.length === 0}
          >
            {clearSelectedLabel ||
              t('admin:networks.bulkSelector.clearSelected')}
          </Button>
        </HStack>
      </HStack>

      {error && (
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{error}</Alert.Description>
          </Alert.Content>
        </Alert.Root>
      )}

      <SimpleGrid columns={{ base: 1, lg: 2 }} gap="4">
        <Box borderWidth="1px" borderRadius="md" p="3">
          <Text fontWeight="medium" mb="3">
            {availableTitle ||
              t('admin:networks.bulkSelector.availableTitle', {
                count: availableTotalCount,
              })}
          </Text>
          <Stack gap="2" maxH="460px" overflowY="auto" pr="1">
            {isLoading && (
              <HStack justify="center" py="4">
                <Spinner size="sm" />
              </HStack>
            )}
            {!isLoading && availableItems.length === 0 && (
              <Text color="fg.muted" fontSize="sm">
                {emptyAvailableLabel ||
                  t('admin:networks.bulkSelector.emptyAvailable')}
              </Text>
            )}
            {!isLoading &&
              availableItems.map((item) => {
                const isSelected = isItemSelected(item)
                return (
                  <Box
                    key={getItemId(item)}
                    borderWidth="1px"
                    borderRadius="md"
                    p="2"
                    cursor="pointer"
                    bg={isSelected ? 'yellow.subtle' : undefined}
                    onClick={() => onToggleItem(item)}
                  >
                    {renderAvailableItem(item, {
                      isSelected,
                      onToggle: () => onToggleItem(item),
                    })}
                  </Box>
                )
              })}
          </Stack>
        </Box>

        <Box borderWidth="1px" borderRadius="md" p="3">
          <Text fontWeight="medium" mb="3">
            {selectedTitle ||
              t('admin:networks.bulkSelector.selectedTitle', {
                count: selectedItems.length,
              })}
          </Text>
          <Stack gap="2" maxH="460px" overflowY="auto" pr="1">
            {selectedItems.length === 0 && (
              <Text color="fg.muted" fontSize="sm">
                {emptySelectedLabel ||
                  t('admin:networks.bulkSelector.emptySelected')}
              </Text>
            )}
            {selectedItems.map((item) => (
              <Box
                key={getItemId(item)}
                borderWidth="1px"
                borderRadius="md"
                p="2"
              >
                {renderSelectedItem(item, {
                  onRemove: () => onRemoveItem(item),
                })}
              </Box>
            ))}
          </Stack>
        </Box>
      </SimpleGrid>

      {availablePageInfo &&
        onNextPage &&
        onPreviousPage &&
        onPageSizeChange && (
          <Pagination
            pageInfo={availablePageInfo}
            totalCount={availableTotalCount}
            pageSize={pageSize}
            onNextPage={onNextPage}
            onPreviousPage={onPreviousPage}
            onPageSizeChange={onPageSizeChange}
            pageSizeOptions={pageSizeOptions}
          />
        )}
    </Stack>
  )
}
