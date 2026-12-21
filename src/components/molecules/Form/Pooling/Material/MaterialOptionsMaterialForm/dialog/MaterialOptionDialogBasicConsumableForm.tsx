import {
  Box,
  Field,
  Grid,
  GridItem,
  Heading,
  HStack,
  Input,
  Separator,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Textarea,
  VStack,
} from '@chakra-ui/react'
import type { Dispatch, RefObject, SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'

import { RequiredAsterisk } from '@/components/atoms/Form/RequiredAsterisk'
import {
  type MaterialOptionImageNode,
  MaterialOptionImagesField,
  type PendingMaterialOptionImage,
} from '@/components/molecules/Form/Pooling/Material/MaterialOptionImagesField'
import { Button } from '@/components/ui/button'
import { InputGroup } from '@/components/ui/input-group'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'
import { MaterialOptionPricingType } from '@/graphql/api/generated'

import {
  clampMaxQtyInputToFloor,
  floorForOptionMaxQtyPerUnit,
  optionKindWizardTitleKey,
} from '../lib/materialOptionsUtils'
import type { Draft, DraftOptionKind } from '../model/materialOptionsModel'

export type MaterialOptionDialogBasicConsumableFormProps = {
  editingId: string | null
  optionKindForBanner: DraftOptionKind
  draft: Draft
  setDraft: Dispatch<SetStateAction<Draft>>
  quantityGroupBorder: string
  quantityGroupBg: string
  linkedMaterialStockManaged: boolean
  showQuantitiesHeadSection: boolean
  hasSecondaryOptionFields: boolean
  showStockManagementSwitch: boolean
  showConsumableStockField: boolean
  showMinMaxPerUnitBox: boolean
  showBasicOptionStockField: boolean
  showSimpleInclusionBlock: boolean
  formIsConsumable: boolean
  editingRowImages: MaterialOptionImageNode[]
  pendingOptionImages: PendingMaterialOptionImage[]
  setPendingOptionImages: Dispatch<SetStateAction<PendingMaterialOptionImage[]>>
  onImagesUpdated: () => void
  pricingFieldError: 'flatFee' | 'percent' | null
  setPricingFieldError: (v: 'flatFee' | 'percent' | null) => void
  flatFeeInputRef: RefObject<HTMLInputElement | null>
  percentInputRef: RefObject<HTMLInputElement | null>
  saveButtonDisabled: boolean
  creating: boolean
  updating: boolean
  uploadingOptionImages: boolean
  onSave: () => Promise<void>
  goCreateWizardBack: () => void
}

export const MaterialOptionDialogBasicConsumableForm = ({
  editingId,
  optionKindForBanner,
  draft,
  setDraft,
  quantityGroupBorder,
  quantityGroupBg,
  linkedMaterialStockManaged,
  showQuantitiesHeadSection,
  hasSecondaryOptionFields,
  showStockManagementSwitch,
  showConsumableStockField,
  showMinMaxPerUnitBox,
  showBasicOptionStockField,
  showSimpleInclusionBlock,
  formIsConsumable,
  editingRowImages,
  pendingOptionImages,
  setPendingOptionImages,
  onImagesUpdated,
  pricingFieldError,
  setPricingFieldError,
  flatFeeInputRef,
  percentInputRef,
  saveButtonDisabled,
  creating,
  updating,
  uploadingOptionImages,
  onSave,
  goCreateWizardBack,
}: MaterialOptionDialogBasicConsumableFormProps) => {
  const { t } = useTranslation()
  return (
    <Grid
      w="full"
      templateColumns={{
        base: '1fr',
        lg: 'minmax(0, 2fr) minmax(0, 1fr)',
      }}
      gap={{ base: 8, lg: 10 }}
      alignItems="stretch"
    >
      <GridItem minW={0}>
        <VStack align="stretch" gap={6}>
          {!editingId ? (
            <Button
              variant="ghost"
              size="xs"
              alignSelf="flex-start"
              h="auto"
              minH={0}
              py={1}
              px={2}
              fontSize="xs"
              fontWeight="normal"
              onClick={goCreateWizardBack}
            >
              {t('pooling.form.addons.wizard.back')}
            </Button>
          ) : null}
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

          <Field.Root required>
            <Field.Label>
              <HStack as="span" gap={1}>
                <span>{t('pooling.form.addons.fields.title')}</span>
                <RequiredAsterisk />
              </HStack>
            </Field.Label>
            <Input
              value={draft.title}
              onChange={(e) =>
                setDraft((d) => ({ ...d, title: e.target.value }))
              }
              placeholder={
                !editingId
                  ? t('pooling.form.addons.fields.titlePlaceholder')
                  : undefined
              }
            />
          </Field.Root>
          <Field.Root>
            <Field.Label>
              {t('pooling.form.addons.fields.description')}
            </Field.Label>
            <Textarea
              value={draft.description}
              onChange={(e) =>
                setDraft((d) => ({
                  ...d,
                  description: e.target.value,
                }))
              }
              rows={4}
            />
          </Field.Root>

          <Box>
            <Text fontSize="sm" fontWeight="semibold" mb={3}>
              {t('pooling.form.addons.sections.images')}
            </Text>
            <MaterialOptionImagesField
              materialOptionId={editingId}
              images={editingRowImages}
              pendingImages={pendingOptionImages}
              onPendingImagesChange={setPendingOptionImages}
              onUpdated={onImagesUpdated}
            />
          </Box>

          <Box>
            <Text fontSize="sm" fontWeight="semibold" mb={3}>
              {t('pooling.form.addons.sections.pricing')}
            </Text>
            <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
              <Field.Root>
                <Field.Label>
                  {t('pooling.form.addons.fields.pricingType')}
                </Field.Label>
                <select
                  value={draft.pricingType}
                  onChange={(e) => {
                    setPricingFieldError(null)
                    setDraft((d) => ({
                      ...d,
                      pricingType: e.target.value as MaterialOptionPricingType,
                    }))
                  }}
                  style={{
                    width: '100%',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '0.375rem',
                  }}
                >
                  <option value={MaterialOptionPricingType.Flat}>
                    {t('pooling.form.addons.pricingTypeFlat')}
                  </option>
                  <option value={MaterialOptionPricingType.PercentOfBooking}>
                    {t('pooling.form.addons.pricingTypePercent')}
                  </option>
                </select>
              </Field.Root>

              {draft.pricingType === MaterialOptionPricingType.Flat ? (
                <Field.Root invalid={pricingFieldError === 'flatFee'}>
                  <Field.Label>
                    <HStack as="span" gap={1}>
                      <span>{t('pooling.form.addons.fields.flatFee')}</span>
                      <RequiredAsterisk />
                    </HStack>
                  </Field.Label>
                  <InputGroup
                    endElement={
                      <Text
                        fontSize="sm"
                        color="fg.muted"
                        fontWeight="medium"
                        me={2}
                      >
                        €
                      </Text>
                    }
                  >
                    <Input
                      ref={flatFeeInputRef}
                      type="text"
                      inputMode="decimal"
                      value={draft.flatFee}
                      onChange={(e) => {
                        if (pricingFieldError === 'flatFee') {
                          setPricingFieldError(null)
                        }
                        setDraft((d) => ({
                          ...d,
                          flatFee: e.target.value,
                        }))
                      }}
                    />
                  </InputGroup>
                  {pricingFieldError === 'flatFee' ? (
                    <Field.ErrorText>
                      {t('pooling.form.addons.validation.flatFee')}
                    </Field.ErrorText>
                  ) : null}
                </Field.Root>
              ) : (
                <Field.Root invalid={pricingFieldError === 'percent'}>
                  <Field.Label>
                    <HStack as="span" gap={1}>
                      <span>{t('pooling.form.addons.fields.percent')}</span>
                      <RequiredAsterisk />
                    </HStack>
                  </Field.Label>
                  <InputGroup
                    endElement={
                      <Text
                        fontSize="sm"
                        color="fg.muted"
                        fontWeight="medium"
                        me={2}
                      >
                        %
                      </Text>
                    }
                  >
                    <Input
                      ref={percentInputRef}
                      type="text"
                      inputMode="decimal"
                      value={draft.percent}
                      onChange={(e) => {
                        if (pricingFieldError === 'percent') {
                          setPricingFieldError(null)
                        }
                        setDraft((d) => ({
                          ...d,
                          percent: e.target.value,
                        }))
                      }}
                    />
                  </InputGroup>
                  {pricingFieldError === 'percent' ? (
                    <Field.ErrorText>
                      {t('pooling.form.addons.validation.percent')}
                    </Field.ErrorText>
                  ) : null}
                </Field.Root>
              )}
            </SimpleGrid>
          </Box>
        </VStack>
      </GridItem>

      <GridItem
        minW={0}
        minH={0}
        display="flex"
        flexDirection="column"
        alignSelf="stretch"
      >
        <Box flex="1" minH={0} flexShrink={1} aria-hidden />
        <VStack align="stretch" gap={6} w="full" flexShrink={0}>
          {showQuantitiesHeadSection ? (
            <Box>
              <Text fontSize="sm" fontWeight="semibold" mb={3}>
                {t('pooling.form.addons.sections.quantities')}
              </Text>
              <VStack align="stretch" gap={4}>
                {showStockManagementSwitch ? (
                  <Box>
                    <HStack
                      justify="space-between"
                      align="flex-start"
                      gap={3}
                      w="full"
                    >
                      <VStack align="start" gap={1} flex="1" minW={0}>
                        <Text fontSize="sm" fontWeight="medium">
                          {t('pooling.form.addons.fields.hasStockManagement')}
                        </Text>
                        <Text fontSize="xs" color="fg.muted">
                          {t(
                            'pooling.form.addons.fields.hasStockManagementHint'
                          )}
                        </Text>
                      </VStack>
                      <Switch.Root
                        checked={draft.hasStockManagement}
                        onCheckedChange={(e) => {
                          const on = e.checked
                          setDraft((d) => {
                            const minN = Number.parseInt(
                              d.minQuantityPerBooking.trim() || '0',
                              10
                            )
                            return {
                              ...d,
                              hasStockManagement: on,
                              ...(!on
                                ? {
                                    maxQuantityPerBooking: '',
                                    stockQuantity: '',
                                    minQuantityPerBooking:
                                      Number.isNaN(minN) || minN > 1
                                        ? '0'
                                        : String(minN),
                                  }
                                : {}),
                            }
                          })
                        }}
                        colorPalette="green"
                      >
                        <Switch.HiddenInput />
                        <Switch.Control>
                          <Switch.Thumb />
                        </Switch.Control>
                      </Switch.Root>
                    </HStack>
                  </Box>
                ) : null}

                {showConsumableStockField ? (
                  <Field.Root>
                    <Field.Label>
                      {t('pooling.form.addons.fields.stock')}
                    </Field.Label>
                    <Text fontSize="xs" color="fg.muted" mb={2}>
                      {t('pooling.form.addons.fields.stockHintConsumable')}
                    </Text>
                    <Input
                      type="number"
                      min={0}
                      value={draft.stockQuantity}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          stockQuantity: e.target.value,
                        }))
                      }
                      placeholder={t(
                        'pooling.form.addons.fields.stockPlaceholder'
                      )}
                    />
                  </Field.Root>
                ) : null}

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
                              const floor = floorForOptionMaxQtyPerUnit(nextMin)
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
                              maxQuantityPerBooking: clampMaxQtyInputToFloor(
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
                        : t('pooling.form.addons.fields.perUnitQuantitiesHint')}
                    </Text>
                  </Box>
                ) : null}

                {showBasicOptionStockField ? (
                  <Field.Root>
                    <Field.Label>
                      {t('pooling.form.addons.fields.stock')}
                    </Field.Label>
                    <Text fontSize="xs" color="fg.muted" mb={2}>
                      {t('pooling.form.addons.fields.stockHint')}
                    </Text>
                    <Input
                      type="number"
                      min={0}
                      value={draft.stockQuantity}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          stockQuantity: e.target.value,
                        }))
                      }
                      placeholder={t(
                        'pooling.form.addons.fields.stockPlaceholder'
                      )}
                    />
                  </Field.Root>
                ) : null}
              </VStack>
            </Box>
          ) : null}

          {showQuantitiesHeadSection && hasSecondaryOptionFields ? (
            <Separator />
          ) : null}

          <VStack align="stretch" gap={4}>
            {showSimpleInclusionBlock ? (
              <HStack justify="space-between" align="center" gap={3} w="full">
                <Text fontSize="sm" flex="1" minW={0}>
                  {t('pooling.form.addons.fields.simpleInclusionRequired')}
                </Text>
                <Switch.Root
                  checked={
                    (Number.parseInt(draft.minQuantityPerBooking, 10) || 0) >= 1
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
          </VStack>
          <VStack align="stretch" w="full" gap={3} pt={8}>
            <Button
              w="full"
              disabled={saveButtonDisabled}
              loading={creating || updating || uploadingOptionImages}
              onClick={() => void onSave()}
            >
              {editingId ? t('global:save') : t('pooling.form.addons.create')}
            </Button>
          </VStack>
        </VStack>
      </GridItem>
    </Grid>
  )
}
