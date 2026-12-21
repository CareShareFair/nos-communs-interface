import {
  Box,
  Checkbox,
  Grid,
  GridItem,
  HStack,
  RadioGroup,
  Separator,
  Text,
  VStack,
} from '@chakra-ui/react'
import React from 'react'
import { Controller, useFieldArray, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'

import {
  DURATION_UNITS,
  DurationUnit,
  MaterialPeriodConfigFormValues,
} from '@/components/molecules/Form/Pooling/Material/types'
import { Field } from '@/components/ui/field'
import { InputGroup } from '@/components/ui/input-group'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'
import {
  MaterialPeriodConfigForm__MaterialFragment,
  RentalPeriodType,
  WeekendMode,
  WeekMode,
} from '@/graphql/api/generated'
import { getPeriodTypeLabelKey } from '@/utils/periodConfig'

interface MaterialPeriodConfigFormProps {
  material?: MaterialPeriodConfigForm__MaterialFragment
}

const ALL_PERIOD_TYPES = [
  RentalPeriodType.Hour,
  RentalPeriodType.HalfDay,
  RentalPeriodType.Day,
  RentalPeriodType.Weekend,
  RentalPeriodType.Week,
  RentalPeriodType.Month,
  RentalPeriodType.Year,
] as const

const getDurationUnitLabelKey = (unit: DurationUnit): string => {
  const unitLabels: Record<DurationUnit, string> = {
    HOUR: 'pooling.material.periodConfig.durationUnit.hour',
    DAY: 'pooling.material.periodConfig.durationUnit.day',
    MONTH: 'pooling.material.periodConfig.durationUnit.month',
    YEAR: 'pooling.material.periodConfig.durationUnit.year',
  }
  return unitLabels[unit]
}

export const MaterialPeriodConfigForm = ({
  material,
}: MaterialPeriodConfigFormProps) => {
  const { t } = useTranslation()
  const { control, watch, setValue, getValues } =
    useFormContext<MaterialPeriodConfigFormValues>()

  const { fields, update } = useFieldArray({
    control,
    name: 'rentalPeriods',
  })

  const enabledPeriods = watch('rentalPeriods') || []
  const defaultPeriodType = watch('defaultPeriodType')

  const handlePeriodToggle = (
    periodType: RentalPeriodType,
    enabled: boolean
  ) => {
    const index = fields.findIndex((field) => field.periodType === periodType)

    if (index >= 0) {
      const currentPeriods = getValues('rentalPeriods') || []
      const currentPeriod = currentPeriods[index]

      const updatedPeriod = {
        ...currentPeriod,
        enabled,
        // Set default modes when enabling
        ...(enabled &&
        periodType === RentalPeriodType.Weekend &&
        !currentPeriod.weekendMode
          ? { weekendMode: WeekendMode.FullOnly }
          : {}),
        ...(enabled &&
        periodType === RentalPeriodType.Week &&
        !currentPeriod.weekMode
          ? { weekMode: WeekMode.MonFri }
          : {}),
      }

      update(index, updatedPeriod)
    }

    // If disabling the default period, clear it
    if (!enabled && defaultPeriodType === periodType) {
      setValue('defaultPeriodType', null)
    }
  }

  const getEnabledPeriodTypes = (): RentalPeriodType[] => {
    const currentPeriods = getValues('rentalPeriods') || []
    const enabledTypes = currentPeriods
      .filter((period) => period?.enabled === true)
      .map((period) => period.periodType)
      .filter(Boolean)
    return Array.from(new Set(enabledTypes))
  }

  const getPeriodByType = (
    periodType: RentalPeriodType
  ): MaterialPeriodConfigFormValues['rentalPeriods'][0] | undefined => {
    let found = enabledPeriods.find(
      (period) => period.periodType === periodType
    )
    if (!found) {
      found = fields.find((field) => field.periodType === periodType) as any
    }
    return found
  }

  // Validation helpers
  const validateForm = (): string | null => {
    const currentPeriods = getValues('rentalPeriods') || []
    const currentDefaultPeriod = getValues('defaultPeriodType')
    const currentMinDuration = getValues('minDuration')
    const currentMaxDuration = getValues('maxDuration')

    const enabledTypes = getEnabledPeriodTypes()
    const enabledPeriodsList = currentPeriods.filter((p) => p?.enabled === true)

    // Check if defaultPeriod is in enabledPeriods
    if (currentDefaultPeriod) {
      const defaultPeriodStr = String(currentDefaultPeriod).toUpperCase()
      const enabledTypesStr = enabledTypes.map((t) => String(t).toUpperCase())

      if (!enabledTypesStr.includes(defaultPeriodStr)) {
        return t(
          'pooling.material.periodConfig.validation.defaultPeriodNotEnabled'
        )
      }
    }

    // Check if all enabled periods have prices
    const periodsWithoutPrice = enabledPeriodsList.filter(
      (period) =>
        period.priceInEuros === null || period.priceInEuros === undefined
    )
    if (periodsWithoutPrice.length > 0) {
      return t('pooling.material.periodConfig.validation.missingPrice')
    }

    // Check minDuration <= maxDuration (would need unit conversion for accurate check)
    if (
      currentMinDuration != null &&
      currentMaxDuration != null &&
      currentMinDuration > currentMaxDuration
    ) {
      // Note: This is a simple check, proper validation would need unit conversion
    }

    return null
  }

  const validationError = validateForm()
  const enabledPeriodTypes = getEnabledPeriodTypes()

  return (
    <VStack gap={4} align="stretch">
      <Text fontSize="sm" color="fg.muted">
        {t('pooling.material.periodConfig.description')}
      </Text>

      {validationError && (
        <Box
          p={3}
          bg="red.50"
          _dark={{ bg: 'red.900/20', borderColor: 'red.800' }}
          borderRadius="md"
          border="1px solid"
          borderColor="red.200"
        >
          <Text fontSize="sm" color="red.600" _dark={{ color: 'red.400' }}>
            {validationError}
          </Text>
        </Box>
      )}

      {/* Period list with inline options */}
      <VStack gap={3} align="stretch">
        <Text fontSize="sm" fontWeight="medium">
          {t('pooling.material.periodConfig.periods.title')}
        </Text>

        {ALL_PERIOD_TYPES.map((periodType) => {
          const period = getPeriodByType(periodType)
          const index = fields.findIndex(
            (field) => field.periodType === periodType
          )
          const isEnabled = period?.enabled ?? false

          return (
            <Box
              key={periodType}
              p={3}
              bg="white"
              _dark={{ bg: 'gray.800', borderColor: 'gray.700' }}
              borderRadius="md"
              border="1px solid"
              borderColor="gray.100"
            >
              <VStack gap={2} align="stretch">
                <HStack gap={4} align="center" justify="space-between">
                  <Checkbox.Root
                    checked={isEnabled}
                    onCheckedChange={(e) =>
                      handlePeriodToggle(periodType, !!e.checked)
                    }
                    size="sm"
                  >
                    <Checkbox.HiddenInput />
                    <Checkbox.Control />
                    <Checkbox.Label>
                      <Text fontSize="sm">
                        {t(getPeriodTypeLabelKey(periodType))}
                      </Text>
                    </Checkbox.Label>
                  </Checkbox.Root>

                  {isEnabled && index >= 0 && (
                    <Controller
                      control={control}
                      name={`rentalPeriods.${index}.priceInEuros`}
                      render={({ field }) => (
                        <NumberInputRoot
                          width="120px"
                          size="sm"
                          min={0}
                          step={0.01}
                          value={
                            field.value !== null && field.value !== undefined
                              ? field.value.toString()
                              : ''
                          }
                          onValueChange={(details) => {
                            // Allow 0 as a valid price (free)
                            const price = isNaN(details.valueAsNumber)
                              ? null
                              : details.valueAsNumber
                            field.onChange(price)
                          }}
                        >
                          <InputGroup
                            endElement={
                              <Box marginRight={3} fontSize="xs">
                                €
                              </Box>
                            }
                          >
                            <NumberInputField />
                          </InputGroup>
                        </NumberInputRoot>
                      )}
                    />
                  )}
                </HStack>

                {/* Weekend mode options - inline */}
                {isEnabled &&
                  periodType === RentalPeriodType.Weekend &&
                  index >= 0 && (
                    <Controller
                      control={control}
                      name={`rentalPeriods.${index}.weekendMode`}
                      render={({ field }) => (
                        <RadioGroup.Root
                          value={field.value || WeekendMode.FullOnly}
                          onValueChange={(e) =>
                            field.onChange(e.value as WeekendMode)
                          }
                          size="sm"
                          ml={6}
                        >
                          <HStack gap={4}>
                            <RadioGroup.Item value={WeekendMode.FullOnly}>
                              <RadioGroup.ItemHiddenInput />
                              <RadioGroup.ItemIndicator />
                              <RadioGroup.ItemText fontSize="xs">
                                {t(
                                  'pooling.material.periodConfig.weekendMode.fullOnly'
                                )}
                              </RadioGroup.ItemText>
                            </RadioGroup.Item>
                            <RadioGroup.Item value={WeekendMode.AllowSingleDay}>
                              <RadioGroup.ItemHiddenInput />
                              <RadioGroup.ItemIndicator />
                              <RadioGroup.ItemText fontSize="xs">
                                {t(
                                  'pooling.material.periodConfig.weekendMode.allowSingleDay'
                                )}
                              </RadioGroup.ItemText>
                            </RadioGroup.Item>
                          </HStack>
                        </RadioGroup.Root>
                      )}
                    />
                  )}

                {/* Week mode options - inline */}
                {isEnabled &&
                  periodType === RentalPeriodType.Week &&
                  index >= 0 && (
                    <Controller
                      control={control}
                      name={`rentalPeriods.${index}.weekMode`}
                      render={({ field }) => (
                        <RadioGroup.Root
                          value={field.value || WeekMode.MonFri}
                          onValueChange={(e) =>
                            field.onChange(e.value as WeekMode)
                          }
                          size="sm"
                          ml={6}
                        >
                          <HStack gap={4}>
                            <RadioGroup.Item value={WeekMode.MonFri}>
                              <RadioGroup.ItemHiddenInput />
                              <RadioGroup.ItemIndicator />
                              <RadioGroup.ItemText fontSize="xs">
                                {t(
                                  'pooling.material.periodConfig.weekMode.monFri'
                                )}
                              </RadioGroup.ItemText>
                            </RadioGroup.Item>
                            <RadioGroup.Item value={WeekMode.MonSun}>
                              <RadioGroup.ItemHiddenInput />
                              <RadioGroup.ItemIndicator />
                              <RadioGroup.ItemText fontSize="xs">
                                {t(
                                  'pooling.material.periodConfig.weekMode.monSun'
                                )}
                              </RadioGroup.ItemText>
                            </RadioGroup.Item>
                          </HStack>
                        </RadioGroup.Root>
                      )}
                    />
                  )}
              </VStack>
            </Box>
          )
        })}
      </VStack>

      {/* Default period and duration settings */}
      {enabledPeriodTypes.length > 0 && (
        <>
          <Separator />

          <Box p={4} bg="gray.50" _dark={{ bg: 'gray.900' }} borderRadius="md">
            <VStack gap={4} align="stretch">
              {/* Default period */}
              <Field label={t('pooling.material.periodConfig.defaultPeriod')}>
                <Controller
                  control={control}
                  name="defaultPeriodType"
                  render={({ field }) => (
                    <NativeSelectRoot size="sm" width="200px">
                      <NativeSelectField
                        value={field.value || ''}
                        onChange={(e) => {
                          const selectedValue = e.target.value || null
                          let normalizedValue = selectedValue
                          if (selectedValue) {
                            normalizedValue =
                              String(selectedValue).toUpperCase()
                            if (normalizedValue === 'HALFDAY')
                              normalizedValue = 'HALF_DAY'
                          }
                          field.onChange(normalizedValue)
                        }}
                      >
                        <option value="">
                          {t('pooling.material.periodConfig.selectPeriod')}
                        </option>
                        {enabledPeriodTypes.map((periodType) => (
                          <option key={periodType} value={periodType}>
                            {t(getPeriodTypeLabelKey(periodType))}
                          </option>
                        ))}
                      </NativeSelectField>
                    </NativeSelectRoot>
                  )}
                />
              </Field>

              {/* Min/Max duration with unit selectors */}
              <Grid templateColumns="repeat(2, 1fr)" gap={4}>
                <GridItem>
                  <Field label={t('pooling.material.periodConfig.minDuration')}>
                    <HStack gap={2}>
                      <Controller
                        control={control}
                        name="minDuration"
                        render={({ field }) => (
                          <NumberInputRoot
                            flex={1}
                            size="sm"
                            min={0}
                            value={field.value?.toString() ?? ''}
                            onValueChange={(details) =>
                              field.onChange(details.valueAsNumber || null)
                            }
                          >
                            <NumberInputField placeholder="Min" />
                          </NumberInputRoot>
                        )}
                      />
                      <Controller
                        control={control}
                        name="minDurationUnit"
                        render={({ field }) => (
                          <NativeSelectRoot size="sm" width="100px">
                            <NativeSelectField
                              value={field.value || 'DAY'}
                              onChange={(e) =>
                                field.onChange(e.target.value as DurationUnit)
                              }
                            >
                              {DURATION_UNITS.map((unit) => (
                                <option key={unit} value={unit}>
                                  {t(getDurationUnitLabelKey(unit))}
                                </option>
                              ))}
                            </NativeSelectField>
                          </NativeSelectRoot>
                        )}
                      />
                    </HStack>
                  </Field>
                </GridItem>
                <GridItem>
                  <Field label={t('pooling.material.periodConfig.maxDuration')}>
                    <HStack gap={2}>
                      <Controller
                        control={control}
                        name="maxDuration"
                        render={({ field }) => (
                          <NumberInputRoot
                            flex={1}
                            size="sm"
                            min={0}
                            value={field.value?.toString() ?? ''}
                            onValueChange={(details) =>
                              field.onChange(details.valueAsNumber || null)
                            }
                          >
                            <NumberInputField placeholder="Max" />
                          </NumberInputRoot>
                        )}
                      />
                      <Controller
                        control={control}
                        name="maxDurationUnit"
                        render={({ field }) => (
                          <NativeSelectRoot size="sm" width="100px">
                            <NativeSelectField
                              value={field.value || 'DAY'}
                              onChange={(e) =>
                                field.onChange(e.target.value as DurationUnit)
                              }
                            >
                              {DURATION_UNITS.map((unit) => (
                                <option key={unit} value={unit}>
                                  {t(getDurationUnitLabelKey(unit))}
                                </option>
                              ))}
                            </NativeSelectField>
                          </NativeSelectRoot>
                        )}
                      />
                    </HStack>
                  </Field>
                </GridItem>
              </Grid>
            </VStack>
          </Box>
        </>
      )}
    </VStack>
  )
}
