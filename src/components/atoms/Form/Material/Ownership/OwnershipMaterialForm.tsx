import {
  Box,
  createListCollection,
  Flex,
  Portal,
  Select,
  Tag as ChakraTag,
  VStack,
} from '@chakra-ui/react'
import * as React from 'react'
import { Controller, Path } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  OwnershipMaterialFormProps,
  OwnershipMaterialOption,
} from '@/components/atoms/Form/Material/Ownership/OwnershipMaterialForm.types'
import { CircleLogo } from '@/components/molecules/User/Circle/CircleLogo'
import { Field } from '@/components/ui/field'

export const OwnershipMaterialForm = <
  TFormValues extends Record<string, unknown>,
>({
  inputName,
  control,
  options = [],
  isMulti = false,
  rules,
  ...otherSelectProps
}: OwnershipMaterialFormProps<TFormValues>) => {
  const { t } = useTranslation()

  return (
    <Controller
      control={control}
      name={inputName as Path<TFormValues>}
      rules={rules}
      render={({
        field: { onChange, onBlur, value, name },
        fieldState: { error },
      }) => {
        const getOptionLabel = (item: OwnershipMaterialOption) =>
          item.disabled
            ? `${item.label} (${t('pooling.form.mainOwnership.disabledSuffix')})`
            : item.label
        const getCircleLogoData = (item: OwnershipMaterialOption) =>
          ({
            id: item.value,
            name: item.label,
            logo: item.logoUrl
              ? {
                  id: `circle-logo-${item.value}`,
                  contentUrl: item.logoUrl,
                }
              : undefined,
          }) as any

        // Convert value to array format
        const selectValue = isMulti
          ? Array.isArray(value)
            ? value.map(String)
            : value
              ? [String(value)]
              : []
          : value
            ? [String(value)]
            : []

        // Get selected items for tags display
        const selectedItems = isMulti
          ? (selectValue as string[])
              .map((val) => options.find((opt) => opt.value === val))
              .filter(
                (item): item is OwnershipMaterialOption => item !== undefined
              )
          : []

        // Filter out selected items from available options
        const availableOptions = isMulti
          ? options.filter((opt) => !selectValue.includes(opt.value))
          : options

        const selectedSingleOption = !isMulti
          ? options.find((opt) => opt.value === selectValue[0])
          : undefined

        const availableCollection = createListCollection({
          items: availableOptions,
          itemToString: (item: OwnershipMaterialOption) => item.label,
          itemToValue: (item: OwnershipMaterialOption) => item.value,
        })

        const handleRemoveTag = (valueToRemove: string) => {
          const opt = options.find((o) => o.value === valueToRemove)
          if (opt?.disabled) {
            return
          }
          if (isMulti) {
            const currentValue = Array.isArray(value) ? value : []
            const newValue = currentValue.filter(
              (v) => String(v) !== valueToRemove
            )
            onChange(newValue)
          }
        }

        const handleSelectChange = (e: { value: string[] }) => {
          if (isMulti && e.value.length > 0) {
            const selectedValue = e.value[0]
            const selectedOption = options.find(
              (opt) => opt.value === selectedValue
            )
            if (selectedOption?.disabled) {
              return
            }
            const currentValue = Array.isArray(value) ? value : []
            const newValue = [...currentValue, selectedValue]
            onChange(newValue)
          } else if (!isMulti && e.value.length > 0) {
            const selectedValue = e.value[0]
            const selectedOption = options.find(
              (opt) => opt.value === selectedValue
            )
            if (selectedOption?.disabled) {
              return
            }
            onChange(selectedValue)
          }
        }

        return (
          <Field
            invalid={!!error}
            errorText={error?.message}
            label={t(`pooling.form.${inputName}.label`)}
          >
            <VStack align="stretch" gap={3}>
              {/* Selected items as tags (displayed above the select) */}
              {isMulti && selectedItems.length > 0 && (
                <Flex wrap="wrap" gap={2}>
                  {selectedItems.map((item) => {
                    if (!item || !item.value || !item.label) {
                      return null
                    }
                    return (
                      <ChakraTag.Root
                        key={item.value}
                        colorPalette="brand"
                        variant="subtle"
                        size="md"
                      >
                        <ChakraTag.Label>
                          <Flex align="center" gap={2}>
                            <CircleLogo
                              circle={getCircleLogoData(item)}
                              size="xs"
                            />
                            <Box>{item.label}</Box>
                          </Flex>
                        </ChakraTag.Label>
                        <ChakraTag.EndElement>
                          {!item.disabled && (
                            <ChakraTag.CloseTrigger
                              onClick={(e) => {
                                e.preventDefault()
                                e.stopPropagation()
                                handleRemoveTag(item.value)
                              }}
                            />
                          )}
                        </ChakraTag.EndElement>
                      </ChakraTag.Root>
                    )
                  })}
                </Flex>
              )}

              {/* Select dropdown */}
              {isMulti ? (
                <Select.Root
                  collection={availableCollection}
                  name={name}
                  value={[]}
                  onValueChange={handleSelectChange}
                  onBlur={onBlur}
                  disabled={!availableOptions || availableOptions.length === 0}
                  size="sm"
                  {...otherSelectProps}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger>
                      <Select.ValueText
                        placeholder={
                          availableOptions.length === 0
                            ? t(`pooling.form.${inputName}.noOptionsMessage`)
                            : t(`pooling.form.${inputName}.placeholder`)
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
                        {availableCollection.items.map(
                          (item: OwnershipMaterialOption) => (
                            <Select.Item item={item} key={item.value}>
                              <Flex
                                align="center"
                                gap={2}
                                pl={(item.depth ?? 0) * 4}
                                opacity={item.disabled ? 0.5 : 1}
                              >
                                <CircleLogo
                                  circle={getCircleLogoData(item)}
                                  size="xs"
                                />
                                <Box>{getOptionLabel(item)}</Box>
                              </Flex>
                              <Select.ItemIndicator />
                            </Select.Item>
                          )
                        )}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              ) : (
                <Select.Root
                  collection={createListCollection({
                    items: options,
                    itemToString: (item: OwnershipMaterialOption) => item.label,
                    itemToValue: (item: OwnershipMaterialOption) => item.value,
                  })}
                  name={name}
                  value={selectValue}
                  onValueChange={(e) => {
                    onChange(e.value[0] ?? null)
                  }}
                  onBlur={onBlur}
                  disabled={!options || options.length === 0}
                  size="sm"
                  {...otherSelectProps}
                >
                  <Select.HiddenSelect />
                  <Select.Control>
                    <Select.Trigger>
                      <Select.ValueText
                        placeholder={t(`pooling.form.${inputName}.placeholder`)}
                      >
                        {selectedSingleOption ? (
                          <Flex align="center" gap={2}>
                            <CircleLogo
                              circle={getCircleLogoData(selectedSingleOption)}
                              size="xs"
                            />
                            <Box>{getOptionLabel(selectedSingleOption)}</Box>
                          </Flex>
                        ) : undefined}
                      </Select.ValueText>
                    </Select.Trigger>
                    <Select.IndicatorGroup>
                      <Select.Indicator />
                    </Select.IndicatorGroup>
                  </Select.Control>
                  <Portal>
                    <Select.Positioner>
                      <Select.Content>
                        {options.map((item: OwnershipMaterialOption) => (
                          <Select.Item item={item} key={item.value}>
                            <Flex
                              align="center"
                              gap={2}
                              pl={(item.depth ?? 0) * 4}
                              opacity={item.disabled ? 0.5 : 1}
                            >
                              <CircleLogo
                                circle={getCircleLogoData(item)}
                                size="xs"
                              />
                              <Box>{getOptionLabel(item)}</Box>
                            </Flex>
                            <Select.ItemIndicator />
                          </Select.Item>
                        ))}
                      </Select.Content>
                    </Select.Positioner>
                  </Portal>
                </Select.Root>
              )}
            </VStack>
          </Field>
        )
      }}
    />
  )
}
