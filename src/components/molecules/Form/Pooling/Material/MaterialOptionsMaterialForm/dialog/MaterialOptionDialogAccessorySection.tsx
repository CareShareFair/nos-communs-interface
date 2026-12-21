import {
  Box,
  Field,
  Flex,
  Heading,
  HStack,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  VStack,
} from '@chakra-ui/react'
import type { Dispatch, SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'

import { RequiredAsterisk } from '@/components/atoms/Form/RequiredAsterisk'
import { MaterialCard } from '@/components/molecules/Cards/MaterialCard/MaterialCard'
import {
  type CatalogPickerItem,
  MaterialCatalogSplitPicker,
} from '@/components/molecules/MaterialCatalogSplitPicker'
import { Button } from '@/components/ui/button'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'
import { Skeleton } from '@/components/ui/skeleton'
import type { MaterialAccessoryCardPreviewQuery } from '@/graphql/api/generated'

import {
  clampMaxQtyInputToFloor,
  floorForOptionMaxQtyPerUnit,
  optionKindWizardTitleKey,
} from '../lib/materialOptionsUtils'
import type { Draft, DraftOptionKind } from '../model/materialOptionsModel'

type PreviewMaterial = MaterialAccessoryCardPreviewQuery['material']

type Props = {
  optionKindForBanner: DraftOptionKind
  editingId: string | null
  showAccessoryLinkedPicker: boolean
  accessoryCatalogSearch: string
  setAccessoryCatalogSearch: (v: string) => void
  accessoryCatalogPickerItems: CatalogPickerItem[]
  accessoryCatalogLoading: boolean
  debouncedAccessoryCatalogSearch: string
  selectedAccessoryCatalogItems: CatalogPickerItem[]
  draft: Draft
  setDraft: Dispatch<SetStateAction<Draft>>
  quantityGroupBorder: string
  quantityGroupBg: string
  accessoryCardLoading: boolean
  accessoryCardError: Error | undefined
  accessoryPreviewMaterial: PreviewMaterial | null | undefined
  showMinMaxPerUnitBox: boolean
  linkedMaterialStockManaged: boolean
  showSimpleInclusionBlock: boolean
  formIsConsumable: boolean
  saveButtonDisabled: boolean
  creating: boolean
  updating: boolean
  uploadingOptionImages: boolean
  onSave: () => Promise<void>
  goCreateWizardBack: () => void
}

export const MaterialOptionDialogAccessorySection = ({
  optionKindForBanner,
  editingId,
  showAccessoryLinkedPicker,
  accessoryCatalogSearch,
  setAccessoryCatalogSearch,
  accessoryCatalogPickerItems,
  accessoryCatalogLoading,
  debouncedAccessoryCatalogSearch,
  selectedAccessoryCatalogItems,
  draft,
  setDraft,
  quantityGroupBorder,
  quantityGroupBg,
  accessoryCardLoading,
  accessoryCardError,
  accessoryPreviewMaterial,
  showMinMaxPerUnitBox,
  linkedMaterialStockManaged,
  showSimpleInclusionBlock,
  formIsConsumable,
  saveButtonDisabled,
  creating,
  updating,
  uploadingOptionImages,
  onSave,
  goCreateWizardBack,
}: Props) => {
  const { t } = useTranslation()
  return (
    <VStack align="stretch" gap={6} w="full">
      <Stack gap={1}>
        <Heading as="h2" size="md" fontWeight="semibold">
          {t(optionKindWizardTitleKey(optionKindForBanner))}
        </Heading>
        {editingId ? (
          <Text
            fontSize="xs"
            color="fg.muted"
            fontStyle="italic"
            lineHeight="1.5"
          >
            {t('pooling.form.addons.wizard.readonlyKindHint')}
          </Text>
        ) : null}
      </Stack>
      {showAccessoryLinkedPicker ? (
        <MaterialCatalogSplitPicker
          search={{
            label: (
              <>
                {t('pooling.form.addons.fields.linkedMaterial')}{' '}
                <RequiredAsterisk />
              </>
            ),
            helperText: t('pooling.form.addons.fields.linkedMaterialHint'),
            placeholder: t(
              'pooling.form.addons.fields.linkedMaterialSearchPlaceholder'
            ),
            value: accessoryCatalogSearch,
            onChange: setAccessoryCatalogSearch,
          }}
          catalogItems={accessoryCatalogPickerItems}
          loading={accessoryCatalogLoading}
          isInitialLoading={
            accessoryCatalogLoading && accessoryCatalogPickerItems.length === 0
          }
          debouncedSearchTerm={debouncedAccessoryCatalogSearch}
          selectionMode="single"
          selectedItems={selectedAccessoryCatalogItems}
          onCatalogItemClick={(item) =>
            setDraft((d) => ({
              ...d,
              linkedMaterialId: item.id,
              linkedMaterialLabel: item.name,
              linkedMaterialInstanceManagementEnabled:
                item.instanceManagementEnabled === true
                  ? true
                  : item.instanceManagementEnabled === false
                    ? false
                    : null,
              ...(item.instanceManagementEnabled === true
                ? {}
                : { maxQuantityPerBooking: '' }),
            }))
          }
          onRemoveSelected={() =>
            setDraft((d) => ({
              ...d,
              linkedMaterialId: null,
              linkedMaterialLabel: null,
              linkedMaterialInstanceManagementEnabled: null,
              maxQuantityPerBooking: '',
            }))
          }
          strings={{
            availableCount: (count: number) =>
              t('pooling.form.addons.linkedMaterialPicker.availableCount', {
                count,
              }),
            selectedTitle: t(
              'pooling.form.addons.linkedMaterialPicker.selectedTitle'
            ),
            selectedEmpty: t(
              'pooling.form.addons.linkedMaterialPicker.selectedEmpty'
            ),
            emptySearchTitle: t(
              'pooling.form.addons.linkedMaterialPicker.emptySearchTitle'
            ),
            emptySearchDescription: t(
              'pooling.form.addons.linkedMaterialPicker.emptySearchDescription'
            ),
            allSelectedTitle: t(
              'pooling.form.addons.linkedMaterialPicker.emptySearchTitle'
            ),
            allSelectedDescription: t(
              'pooling.form.addons.linkedMaterialPicker.emptySearchDescription'
            ),
            clearSelection: t('pooling.addFromTemplates.clearSelection'),
            removeSelection: t(
              'pooling.form.addons.linkedMaterialPicker.removeSelection'
            ),
          }}
          useMobileBottomActionBar={false}
          rightColumnVariant="previewOnly"
          desktopCatalogColumns={2}
          catalogCardLayout="compact"
          singleSelectionFooter={
            draft.linkedMaterialId?.trim() ? (
              <>
                {accessoryCardLoading ? (
                  <Skeleton height="400px" rounded="xl" />
                ) : accessoryCardError ? (
                  <Text fontSize="sm" color="red.500">
                    {t('pooling.form.addons.accessoryPreview.loadError')}
                  </Text>
                ) : accessoryPreviewMaterial ? (
                  <VStack align="stretch" gap={4} w="full">
                    <Flex justify="center" w="full">
                      <MaterialCard
                        material={accessoryPreviewMaterial}
                        previewMode
                      />
                    </Flex>
                    {showMinMaxPerUnitBox ? (
                      <Box
                        rounded="lg"
                        borderWidth="1px"
                        borderColor={quantityGroupBorder}
                        bg={quantityGroupBg}
                        p={4}
                      >
                        <Text fontSize="sm" fontWeight="semibold" mb={4}>
                          {t('pooling.form.addons.fields.perUnitRangeTitle')}
                        </Text>
                        <SimpleGrid
                          columns={{ base: 1, md: 2 }}
                          gap={4}
                          alignItems="flex-start"
                        >
                          <Field.Root>
                            <Field.Label>
                              {t('pooling.form.addons.fields.minQty')}
                            </Field.Label>
                            <NumberInputRoot
                              w="full"
                              size="sm"
                              min={0}
                              step={1}
                              value={draft.minQuantityPerBooking}
                              onValueChange={(details) =>
                                setDraft((d) => {
                                  const nextMin = details.value
                                  const floor =
                                    floorForOptionMaxQtyPerUnit(nextMin)
                                  const maxT = d.maxQuantityPerBooking.trim()
                                  let nextMax = d.maxQuantityPerBooking
                                  if (maxT !== '') {
                                    const maxN = Number.parseInt(maxT, 10)
                                    if (!Number.isNaN(maxN) && maxN < floor) {
                                      nextMax = String(floor)
                                    }
                                  }
                                  return {
                                    ...d,
                                    minQuantityPerBooking: nextMin,
                                    maxQuantityPerBooking: nextMax,
                                  }
                                })
                              }
                            >
                              <NumberInputField
                                placeholder={t(
                                  'pooling.form.addons.fields.minQtyPlaceholder'
                                )}
                              />
                            </NumberInputRoot>
                          </Field.Root>

                          <Field.Root>
                            <Field.Label>
                              {t('pooling.form.addons.fields.maxQty')}
                            </Field.Label>
                            <NumberInputRoot
                              w="full"
                              size="sm"
                              min={floorForOptionMaxQtyPerUnit(
                                draft.minQuantityPerBooking
                              )}
                              step={1}
                              clampValueOnBlur={false}
                              value={draft.maxQuantityPerBooking}
                              onValueChange={(details) =>
                                setDraft((d) => ({
                                  ...d,
                                  maxQuantityPerBooking:
                                    clampMaxQtyInputToFloor(
                                      details.value,
                                      d.minQuantityPerBooking
                                    ),
                                }))
                              }
                            >
                              <NumberInputField />
                            </NumberInputRoot>
                          </Field.Root>
                        </SimpleGrid>
                        <Text fontSize="xs" color="fg.muted" mt={3}>
                          {linkedMaterialStockManaged
                            ? t(
                                'pooling.form.addons.fields.perUnitQuantitiesHintAccessory'
                              )
                            : t(
                                'pooling.form.addons.fields.perUnitQuantitiesHint'
                              )}
                        </Text>
                      </Box>
                    ) : null}
                  </VStack>
                ) : (
                  <Text fontSize="sm" color="fg.muted">
                    {t('pooling.form.addons.accessoryPreview.loadError')}
                  </Text>
                )}
              </>
            ) : null
          }
          previewOnlyTrailing={
            <VStack
              align="stretch"
              w="full"
              gap={4}
              pt={4}
              borderTopWidth="1px"
              borderTopColor="border.subtle"
            >
              {showSimpleInclusionBlock ? (
                <HStack justify="space-between" align="center" gap={3} w="full">
                  <Text fontSize="sm" flex="1" minW={0}>
                    {t('pooling.form.addons.fields.simpleInclusionRequired')}
                  </Text>
                  <Switch.Root
                    checked={
                      (Number.parseInt(draft.minQuantityPerBooking, 10) || 0) >=
                      1
                    }
                    onCheckedChange={(e) =>
                      setDraft((d) => ({
                        ...d,
                        minQuantityPerBooking: e.checked ? '1' : '0',
                      }))
                    }
                    colorPalette="green"
                  >
                    <Switch.HiddenInput />
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Root>
                </HStack>
              ) : null}
              {formIsConsumable ? (
                <HStack justify="space-between" align="center" gap={3} w="full">
                  <Text fontSize="sm" flex="1" minW={0}>
                    {t('pooling.form.addons.fields.refundableIfUnused')}
                  </Text>
                  <Switch.Root
                    checked={draft.refundableIfUnused}
                    onCheckedChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        refundableIfUnused: e.checked,
                      }))
                    }
                    colorPalette="green"
                  >
                    <Switch.HiddenInput />
                    <Switch.Control>
                      <Switch.Thumb />
                    </Switch.Control>
                  </Switch.Root>
                </HStack>
              ) : null}
              {!editingId ? (
                <Button
                  variant="ghost"
                  alignSelf="flex-start"
                  onClick={goCreateWizardBack}
                >
                  {t('pooling.form.addons.wizard.back')}
                </Button>
              ) : null}
              <Button
                w="full"
                disabled={saveButtonDisabled}
                loading={creating || updating || uploadingOptionImages}
                onClick={() => void onSave()}
              >
                {editingId ? t('global:save') : t('pooling.form.addons.create')}
              </Button>
            </VStack>
          }
        />
      ) : null}
    </VStack>
  )
}
