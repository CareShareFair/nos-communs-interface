import { useQuery } from '@apollo/client/react'
import {
  Button,
  Drawer,
  Field,
  HStack,
  Input,
  Kbd,
  Portal,
  Stack,
  Tag,
  Text,
} from '@chakra-ui/react'
import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuFilter, LuX, LuZap } from 'react-icons/lu'

import { KeyboardShortcutBadge } from '@/components/atoms/Badge'
import { CategorySelect } from '@/components/atoms/Form/Material/CategorySelect'
import { MultiSelect, MultiSelectOption } from '@/components/ui/multi-select'
import { Switch } from '@/components/ui/switch'
import { MaterialCategorySelectDocument } from '@/graphql/api/generated'
import { useKeyboardShortcut } from '@/hooks/useKeyboardShortcut'

type MyMaterialsFilterValues = {
  searchTerms?: string
  name?: string
  brand?: string
  model?: string
  reference?: string
  selectedCategoryIds?: string[]
  selectedNetworkCircleSlugs?: string[]
}

type MyMaterialsFiltersDrawerProps = {
  isOpen: boolean
  onClose: () => void
  onToggle: () => void
  isNetwork: boolean
  showPausedMaterials: boolean
  filters: MyMaterialsFilterValues
  networkCircleOptions: MultiSelectOption[]
  onShowPausedChange: (value: boolean) => void
  onFiltersChange: (next: Partial<MyMaterialsFilterValues>) => void
  onReset: () => void
}

export const MyMaterialsFiltersDrawer = ({
  isOpen,
  onClose,
  onToggle,
  isNetwork,
  showPausedMaterials,
  filters,
  networkCircleOptions,
  onShowPausedChange,
  onFiltersChange,
  onReset,
}: MyMaterialsFiltersDrawerProps) => {
  const { t } = useTranslation()
  const [categoryInputValue, setCategoryInputValue] = useState('')
  const { data: categoriesData } = useQuery(MaterialCategorySelectDocument, {
    variables: { first: 200 },
  })

  const categoryLabelById = useMemo(() => {
    const map = new Map<string, string>()
    for (const edge of categoriesData?.materialCategories?.edges ?? []) {
      const category = edge?.node
      if (category?.id) {
        map.set(category.id, category.name)
      }
    }
    return map
  }, [categoriesData?.materialCategories?.edges])

  const handleAddCategory = (categoryId: string) => {
    if (!categoryId) return
    const current = filters.selectedCategoryIds ?? []
    if (!current.includes(categoryId)) {
      onFiltersChange({ selectedCategoryIds: [...current, categoryId] })
    }
    // Keep the tree selector ready for another category selection.
    setCategoryInputValue('')
  }

  const handleRemoveCategory = (categoryId: string) => {
    onFiltersChange({
      selectedCategoryIds: (filters.selectedCategoryIds ?? []).filter(
        (id) => id !== categoryId
      ),
    })
  }

  useKeyboardShortcut({
    key: 'F',
    ctrlKey: true,
    shiftKey: true,
    onTrigger: onToggle,
    label: t('global:filters'),
  })

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={({ open }) => {
        if (!open) onClose()
      }}
      placement="end"
      size="md"
    >
      <Portal>
        <Drawer.Backdrop _closed={{ pointerEvents: 'none' }} />
        <Drawer.Positioner>
          <Drawer.Content>
            <Drawer.Header>
              <Drawer.Title>
                <HStack gap="2">
                  <LuFilter />
                  <Text>{t('global:filters')}</Text>
                </HStack>
              </Drawer.Title>
              <HStack gap="3" mr="10">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={onReset}
                  colorPalette="red"
                >
                  <LuX />
                  {t('global:reset')}
                </Button>
                <Drawer.CloseTrigger asChild>
                  <Button variant="ghost" size="sm" ml="2">
                    <LuX />
                  </Button>
                </Drawer.CloseTrigger>
              </HStack>
            </Drawer.Header>

            <Drawer.Body>
              <Stack gap="6">
                <Field.Root>
                  <Field.Label>{t('pooling.filters.searchTerms')}</Field.Label>
                  <Input
                    value={filters.searchTerms ?? ''}
                    onChange={(e) =>
                      onFiltersChange({ searchTerms: e.target.value })
                    }
                    placeholder={t('global:search')}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t('pooling.filters.name')}</Field.Label>
                  <Input
                    value={filters.name ?? ''}
                    onChange={(e) => onFiltersChange({ name: e.target.value })}
                    placeholder={t('pooling.filters.name')}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t('pooling.filters.brand')}</Field.Label>
                  <Input
                    value={filters.brand ?? ''}
                    onChange={(e) => onFiltersChange({ brand: e.target.value })}
                    placeholder={t('pooling.filters.brand')}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t('pooling.filters.model')}</Field.Label>
                  <Input
                    value={filters.model ?? ''}
                    onChange={(e) => onFiltersChange({ model: e.target.value })}
                    placeholder={t('pooling.filters.model')}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t('pooling.filters.category')}</Field.Label>
                  <Stack gap="2">
                    <CategorySelect
                      value={categoryInputValue}
                      onValueChange={handleAddCategory}
                      emptyOptionLabel={t('pooling.filters.categoryAll')}
                    />
                    {(filters.selectedCategoryIds?.length ?? 0) > 0 ? (
                      <HStack gap="2" wrap="wrap">
                        {(filters.selectedCategoryIds ?? []).map(
                          (categoryId) => (
                            <Tag.Root
                              key={categoryId}
                              colorPalette="brand"
                              variant="subtle"
                            >
                              <Tag.Label>
                                {categoryLabelById.get(categoryId) ??
                                  categoryId}
                              </Tag.Label>
                              <Tag.EndElement>
                                <Tag.CloseTrigger
                                  onClick={(e) => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    handleRemoveCategory(categoryId)
                                  }}
                                />
                              </Tag.EndElement>
                            </Tag.Root>
                          )
                        )}
                      </HStack>
                    ) : null}
                  </Stack>
                </Field.Root>

                <Field.Root>
                  <Field.Label>{t('pooling.filters.reference')}</Field.Label>
                  <Input
                    value={filters.reference ?? ''}
                    onChange={(e) =>
                      onFiltersChange({ reference: e.target.value })
                    }
                    placeholder={t('pooling.filters.reference')}
                  />
                </Field.Root>

                <Field.Root>
                  <Field.Label>
                    {t('pooling.my_materials.index.actions.showPaused')}
                  </Field.Label>
                  <Switch
                    checked={showPausedMaterials}
                    onCheckedChange={(e: { checked: boolean }) =>
                      onShowPausedChange(e.checked)
                    }
                    colorPalette="brand"
                  />
                </Field.Root>

                {isNetwork ? (
                  <Field.Root>
                    <Field.Label>
                      {t('pooling.filters.selectCommunities')}
                    </Field.Label>
                    <MultiSelect
                      options={networkCircleOptions}
                      value={filters.selectedNetworkCircleSlugs ?? []}
                      onChange={(selectedNetworkCircleSlugs) =>
                        onFiltersChange({ selectedNetworkCircleSlugs })
                      }
                      placeholder={t('pooling.filters.selectCommunities')}
                      noOptionsMessage={t('pooling.filters.noCommunities')}
                    />
                  </Field.Root>
                ) : null}
              </Stack>
            </Drawer.Body>

            <Drawer.Footer>
              <HStack justify="space-between" align="center" w="full">
                <KeyboardShortcutBadge
                  tooltipContent={
                    <HStack gap="1">
                      <Kbd>Ctrl</Kbd>
                      <Text>+</Text>
                      <Kbd>Shift</Kbd>
                      <Text>+</Text>
                      <Kbd>F</Kbd>
                    </HStack>
                  }
                  icon={<LuZap />}
                />
                <Text fontSize="sm" color="fg.muted">
                  {t('global:filters')}
                </Text>
              </HStack>
            </Drawer.Footer>
          </Drawer.Content>
        </Drawer.Positioner>
      </Portal>
    </Drawer.Root>
  )
}
