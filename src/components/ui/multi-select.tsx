import {
  Box,
  Button,
  createListCollection,
  Flex,
  Input,
  Portal,
  Select,
  Tag as ChakraTag,
  VStack,
} from '@chakra-ui/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'

export interface MultiSelectOption {
  value: string
  label: string
  group?: string
}

export interface MultiSelectProps {
  options: MultiSelectOption[]
  value: string[]
  onChange: (value: string[]) => void
  searchValue?: string
  onSearchChange?: (value: string) => void
  searchPlaceholder?: string
  placeholder?: string
  noOptionsMessage?: string
  label?: string
  errorText?: string
  disabled?: boolean
  size?: 'xs' | 'sm' | 'md' | 'lg'
  colorPalette?:
    | 'brand'
    | 'blue'
    | 'gray'
    | 'yellow'
    | 'red'
    | 'green'
    | 'purple'
    | 'pink'
  onBlur?: () => void
  /** When set, only this many tags are shown; additional selection count is summarized beside them. */
  maxVisibleTags?: number
  /**
   * i18n key for the "+ N …" summary when tags are collapsed (default: global:multiSelect.collapsedMore).
   * Must accept {{count}}.
   */
  collapsedSelectionTranslationKey?: string
  /** Resolve label for a value when it is not present in options (e.g. selected items not in current filter). */
  getLabelForValue?: (value: string) => string | undefined
  /**
   * When true, an option is treated as already selected even if `value` uses a different id string (e.g. same circle, different IRI shape).
   */
  isOptionValueSelected?: (optionValue: string) => boolean
}

export const MultiSelect = ({
  options,
  value,
  onChange,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  placeholder,
  noOptionsMessage,
  label,
  errorText,
  disabled = false,
  size = 'sm',
  colorPalette = 'blue',
  onBlur,
  maxVisibleTags,
  collapsedSelectionTranslationKey,
  getLabelForValue,
  isOptionValueSelected,
}: MultiSelectProps) => {
  const { t } = useTranslation()
  const [tagsExpanded, setTagsExpanded] = React.useState(false)

  // Chakra's Tag recipe only supports sm | md | lg | xl (no xs), so map the
  // shared `xs` size to the closest valid Tag size.
  const tagSize: 'sm' | 'md' | 'lg' = size === 'xs' ? 'sm' : size

  // Get selected items for tags display
  const selectedItems = React.useMemo(
    () =>
      value
        .map((val) => {
          const fromOptions = options.find((opt) => opt.value === val)
          if (fromOptions) return fromOptions
          const fallbackLabel = getLabelForValue?.(val)
          if (fallbackLabel) {
            return { value: val, label: fallbackLabel }
          }
          return undefined
        })
        .filter((item): item is MultiSelectOption => item !== undefined),
    [value, options, getLabelForValue]
  )

  const hiddenTagCount = React.useMemo(() => {
    if (maxVisibleTags == null || maxVisibleTags < 1) {
      return 0
    }
    return Math.max(0, selectedItems.length - maxVisibleTags)
  }, [selectedItems.length, maxVisibleTags])

  React.useEffect(() => {
    if (hiddenTagCount === 0) {
      setTagsExpanded(false)
    }
  }, [hiddenTagCount])

  const visibleSelectedItems = React.useMemo(() => {
    if (maxVisibleTags == null || maxVisibleTags < 1 || tagsExpanded) {
      return selectedItems
    }
    return selectedItems.slice(0, maxVisibleTags)
  }, [selectedItems, maxVisibleTags, tagsExpanded])

  // Filter out selected items from available options
  const availableOptions = React.useMemo(
    () =>
      options.filter((opt) => {
        if (value.includes(opt.value)) {
          return false
        }
        if (isOptionValueSelected?.(opt.value)) {
          return false
        }
        return true
      }),
    [options, value, isOptionValueSelected]
  )

  // Create collection for available options
  const availableCollection = React.useMemo(
    () =>
      createListCollection({
        items: availableOptions,
        itemToString: (item: MultiSelectOption) => item.label,
        itemToValue: (item: MultiSelectOption) => item.value,
      }),
    [availableOptions]
  )

  const handleRemoveTag = (valueToRemove: string) => {
    const newValue = value.filter((v) => v !== valueToRemove)
    onChange(newValue)
  }

  const handleSelectChange = (e: { value: string[] }) => {
    if (e.value.length > 0) {
      const selectedValue = e.value[0]
      const newValue = [...value, selectedValue]
      onChange(newValue)
    }
  }

  return (
    <VStack align="stretch" gap={3} w="full">
      {/* Selected items as tags (displayed above the select) */}
      {selectedItems.length > 0 && (
        <Flex wrap="wrap" gap={2} w="full" alignItems="center">
          {visibleSelectedItems.map((item) => {
            if (!item || !item.value || !item.label) {
              return null
            }
            return (
              <ChakraTag.Root
                key={item.value}
                colorPalette={colorPalette}
                variant="subtle"
                size={tagSize}
                cursor="pointer"
                onClick={() => handleRemoveTag(item.value)}
              >
                <ChakraTag.Label>{item.label}</ChakraTag.Label>
                <ChakraTag.EndElement>
                  <ChakraTag.CloseTrigger
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      handleRemoveTag(item.value)
                    }}
                  />
                </ChakraTag.EndElement>
              </ChakraTag.Root>
            )
          })}
          {hiddenTagCount > 0 && !tagsExpanded && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              flexShrink={0}
              h="auto"
              minH="auto"
              py={1}
              px={2}
              fontWeight="normal"
              color="fg.muted"
              onClick={() => setTagsExpanded(true)}
            >
              {t(
                collapsedSelectionTranslationKey ??
                  'global:multiSelect.collapsedMore',
                { count: hiddenTagCount }
              )}
            </Button>
          )}
          {hiddenTagCount > 0 && tagsExpanded && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              flexShrink={0}
              h="auto"
              minH="auto"
              py={1}
              px={2}
              fontWeight="normal"
              color="fg.muted"
              onClick={() => setTagsExpanded(false)}
            >
              {t('global:multiSelect.collapseTags')}
            </Button>
          )}
        </Flex>
      )}

      {/* Select dropdown */}
      <Select.Root
        collection={availableCollection}
        value={[]}
        onValueChange={handleSelectChange}
        onBlur={onBlur}
        closeOnSelect={false}
        disabled={disabled || availableOptions.length === 0}
        positioning={{ sameWidth: true }}
        size={size}
        w="full"
      >
        <Select.HiddenSelect />
        <Select.Control>
          <Select.Trigger>
            <Select.ValueText
              placeholder={
                availableOptions.length === 0
                  ? noOptionsMessage || t('global:noOptions')
                  : placeholder || t('global:select')
              }
            />
          </Select.Trigger>
          <Select.IndicatorGroup>
            <Select.Indicator />
          </Select.IndicatorGroup>
        </Select.Control>
        <Portal>
          <Select.Positioner zIndex="max">
            <Select.Content>
              {onSearchChange && (
                <Box px={2} pt={2} pb={1}>
                  <Input
                    value={searchValue ?? ''}
                    onChange={(event) => onSearchChange(event.target.value)}
                    aria-label={searchPlaceholder || t('global:search')}
                    placeholder={searchPlaceholder || t('global:search')}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                    size={size}
                  />
                </Box>
              )}
              {availableCollection.items.map((item: MultiSelectOption) => (
                <Select.Item item={item} key={item.value}>
                  {item.label}
                  <Select.ItemIndicator />
                </Select.Item>
              ))}
            </Select.Content>
          </Select.Positioner>
        </Portal>
      </Select.Root>
    </VStack>
  )
}
