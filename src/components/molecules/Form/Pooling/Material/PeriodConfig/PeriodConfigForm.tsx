/**
 * Unified Period Configuration Form
 *
 * A single component that can be used for both:
 * - Global period configuration (scope: 'global')
 * - Community-specific period configuration (scope: 'community')
 *
 * Uses Zustand store for state management.
 */

import {
  Box,
  Checkbox,
  Flex,
  Grid,
  GridItem,
  HStack,
  RadioGroup,
  Separator,
  Text,
  VStack,
} from '@chakra-ui/react'
import { Controller, useFormContext } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { FaThumbsUp } from 'react-icons/fa'

import { useAuth } from '@/auth/useAuth'
import { EditMaterialFormFormValues } from '@/components/molecules/Form/Pooling/Material/types'
import { Field } from '@/components/ui/field'
import { InputGroup } from '@/components/ui/input-group'
import {
  NativeSelectField,
  NativeSelectRoot,
} from '@/components/ui/native-select'
import { NumberInputField, NumberInputRoot } from '@/components/ui/number-input'
import {
  ALL_PERIOD_TYPES,
  DayAmplitude,
  DEFAULT_OP_END,
  DEFAULT_OP_START,
  DurationUnit,
  getAmplitudeInHours,
  getAvailableDurationUnits,
  getDefaultDurationUnit,
  getDurationUnitLabelKey,
  getEnabledPeriodTypes,
  getPeriodTypeLabelKey,
  getValidationErrorKey,
  PeriodConfig,
  ValidationError,
} from '@/domain/pooling/periodConfig'
import {
  RentalPeriodType,
  WeekendMode,
  WeekMode,
} from '@/graphql/api/generated'
import {
  useGlobalPeriodConfig,
  usePeriodConfigActions,
  usePeriodConfigStore,
} from '@/stores/pooling/periodConfigStore'

// ============================================
// DAY AMPLITUDE SECTION
// ============================================

interface DayAmplitudeSectionProps {
  dayAmplitude: DayAmplitude
  amplitudeInHours: number
  onChange: (amplitude: DayAmplitude) => void
}

const DayAmplitudeSection = ({
  dayAmplitude,
  amplitudeInHours,
  onChange,
}: DayAmplitudeSectionProps) => {
  const { t } = useTranslation()

  return (
    <Box
      p={3}
      bg="brand.50"
      _dark={{ bg: 'blue.900/20', borderColor: 'blue.800' }}
      borderRadius="md"
      border="1px solid"
      borderColor="brand.100"
      mt={2}
    >
      <VStack gap={3} align="stretch">
        <Text fontSize="sm" fontWeight="medium">
          {t('pooling.form.conditions.dayAmplitude.title')}
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {t('pooling.form.conditions.dayAmplitude.helper')}
        </Text>
        <Grid templateColumns="repeat(2, 1fr)" gap={3}>
          <GridItem>
            <Field label={t('pooling.form.conditions.dayAmplitude.startHour')}>
              <NumberInputRoot
                size="sm"
                min={0}
                max={23}
                value={dayAmplitude.startHour?.toString() ?? ''}
                onValueChange={(details) => {
                  const val =
                    details.value === '' ? null : details.valueAsNumber
                  onChange({
                    ...dayAmplitude,
                    startHour: isNaN(val as number) ? null : val,
                  })
                }}
              >
                <NumberInputField placeholder={String(DEFAULT_OP_START)} />
              </NumberInputRoot>
            </Field>
          </GridItem>
          <GridItem>
            <Field label={t('pooling.form.conditions.dayAmplitude.endHour')}>
              <NumberInputRoot
                size="sm"
                min={1}
                max={24}
                value={dayAmplitude.endHour?.toString() ?? ''}
                onValueChange={(details) => {
                  const val =
                    details.value === '' ? null : details.valueAsNumber
                  onChange({
                    ...dayAmplitude,
                    endHour: isNaN(val as number) ? null : val,
                  })
                }}
              >
                <NumberInputField placeholder={String(DEFAULT_OP_END)} />
              </NumberInputRoot>
            </Field>
          </GridItem>
        </Grid>
        {amplitudeInHours <= 4 && (
          <Text
            fontSize="xs"
            color="orange.600"
            _dark={{ color: 'orange.400' }}
          >
            {t('pooling.form.conditions.dayAmplitude.halfDayDisabled')}
          </Text>
        )}
      </VStack>
    </Box>
  )
}

// ============================================
// TYPES
// ============================================

interface PeriodConfigFormProps {
  /** Configuration scope */
  scope: 'global' | 'community'
  /** Community ID (required if scope is 'community') */
  communityId?: string
  /** Show pricing mode toggle (simple price vs period pricing) */
  showPricingModeToggle?: boolean
  /** Currency symbol for price display */
  currencySymbol?: string
  /** Force simple price mode display (used when toggle is hidden but we want simple mode) */
  isSimpleMode?: boolean
  /** Hide the duration settings section */
  hideDuration?: boolean
  /** Only show the duration settings section (hides pricing completely) */
  onlyDuration?: boolean
}

// ============================================
// SUB-COMPONENTS
// ============================================

interface PeriodCardProps {
  periodType: RentalPeriodType
  enabled: boolean
  priceInEuros: number | null
  weekMode: WeekMode | null
  weekendMode: WeekendMode | null
  onToggle: (enabled: boolean) => void
  onPriceChange: (price: number | null) => void
  onWeekModeChange: (mode: WeekMode) => void
  onWeekendModeChange: (mode: WeekendMode) => void
  currencySymbol: string
  /** Validation error for this period (e.g., missing price) */
  error?: ValidationError | null
  /** When true, the checkbox is disabled (e.g., HALF_DAY when amplitude <= 4h) */
  disabled?: boolean
  /** Tooltip shown on disabled checkbox */
  disabledReason?: string
}

const PeriodCard = ({
  periodType,
  enabled,
  priceInEuros,
  weekMode,
  weekendMode,
  onToggle,
  onPriceChange,
  onWeekModeChange,
  onWeekendModeChange,
  currencySymbol,
  error,
  disabled = false,
  disabledReason,
}: PeriodCardProps) => {
  const { t } = useTranslation()

  // Only show error if period is enabled and has an error
  const hasError = enabled && !!error
  const hasPriceError = hasError && error?.code === 'MISSING_PRICE'

  return (
    <Box
      p={3}
      bg="white"
      _dark={{
        bg: 'gray.800',
        borderColor: hasError ? 'red.500' : 'gray.700',
      }}
      borderRadius="xl"
      border="1px solid"
      borderColor={hasError ? 'red.300' : 'gray.100'}
      transition="border-color 0.2s"
    >
      <VStack gap={2} align="stretch">
        <HStack gap={4} align="center" justify="space-between">
          <Checkbox.Root
            checked={enabled}
            onCheckedChange={(e) => !disabled && onToggle(!!e.checked)}
            size="sm"
            disabled={disabled}
          >
            <Checkbox.HiddenInput />
            <Checkbox.Control />
            <Checkbox.Label>
              <Text fontSize="sm" color={disabled ? 'fg.muted' : undefined}>
                {t(getPeriodTypeLabelKey(periodType))}
              </Text>
            </Checkbox.Label>
          </Checkbox.Root>
          {disabled && disabledReason && (
            <Text fontSize="xs" color="fg.muted" ml={6}>
              {disabledReason}
            </Text>
          )}

          {enabled && (
            <VStack gap={1} align="flex-end">
              <NumberInputRoot
                width="120px"
                size="sm"
                min={0}
                step={0.01}
                value={priceInEuros?.toString() ?? ''}
                onValueChange={(details) =>
                  onPriceChange(details.valueAsNumber ?? null)
                }
              >
                <InputGroup
                  endElement={
                    <Box marginRight={3} fontSize="xs">
                      {currencySymbol}
                    </Box>
                  }
                >
                  <NumberInputField
                    borderColor={hasPriceError ? 'red.300' : undefined}
                    _focus={{
                      borderColor: hasPriceError ? 'red.400' : undefined,
                    }}
                    _dark={{
                      borderColor: hasPriceError ? 'red.500' : undefined,
                    }}
                  />
                </InputGroup>
              </NumberInputRoot>
              {hasPriceError && (
                <Text fontSize="xs" color="red.500">
                  {t(getValidationErrorKey(error!.code))}
                </Text>
              )}
            </VStack>
          )}
        </HStack>

        {/* Weekend mode options */}
        {enabled && periodType === RentalPeriodType.Weekend && (
          <RadioGroup.Root
            value={weekendMode || WeekendMode.FullOnly}
            onValueChange={(e) => onWeekendModeChange(e.value as WeekendMode)}
            size="sm"
            ml={6}
          >
            <HStack gap={4}>
              <RadioGroup.Item value={WeekendMode.FullOnly}>
                <RadioGroup.ItemHiddenInput />
                <RadioGroup.ItemIndicator />
                <RadioGroup.ItemText fontSize="xs">
                  {t('pooling.material.periodConfig.weekendMode.fullOnly')}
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

        {/* Week mode options */}
        {enabled && periodType === RentalPeriodType.Week && (
          <RadioGroup.Root
            value={weekMode || WeekMode.MonFri}
            onValueChange={(e) => onWeekModeChange(e.value as WeekMode)}
            size="sm"
            ml={6}
          >
            <HStack gap={4}>
              <RadioGroup.Item value={WeekMode.MonFri}>
                <RadioGroup.ItemHiddenInput />
                <RadioGroup.ItemIndicator />
                <RadioGroup.ItemText fontSize="xs">
                  {t('pooling.material.periodConfig.weekMode.monFri')}
                </RadioGroup.ItemText>
              </RadioGroup.Item>
              <RadioGroup.Item value={WeekMode.MonSun}>
                <RadioGroup.ItemHiddenInput />
                <RadioGroup.ItemIndicator />
                <RadioGroup.ItemText fontSize="xs">
                  {t('pooling.material.periodConfig.weekMode.monSun')}
                </RadioGroup.ItemText>
              </RadioGroup.Item>
            </HStack>
          </RadioGroup.Root>
        )}
      </VStack>
    </Box>
  )
}

// ============================================
// DURATION SETTINGS SECTION
// ============================================

interface DurationSettingsSectionProps {
  config: PeriodConfig
  enabledPeriodTypes: RentalPeriodType[]
  showDefaultPeriod?: boolean // Only show in simple pricing mode
  hideDuration?: boolean // Hide min/max duration inputs
  onDefaultPeriodChange: (periodType: string) => void
  onMinDurationChange: (value: number | null) => void
  onMinDurationUnitChange: (unit: DurationUnit) => void
  onMaxDurationChange: (value: number | null) => void
  onMaxDurationUnitChange: (unit: DurationUnit) => void
}

const DurationSettingsSection = ({
  config,
  enabledPeriodTypes,
  showDefaultPeriod = true,
  hideDuration = false,
  onDefaultPeriodChange,
  onMinDurationChange,
  onMinDurationUnitChange,
  onMaxDurationChange,
  onMaxDurationUnitChange,
}: DurationSettingsSectionProps) => {
  const { t } = useTranslation()

  // Calculate available duration units based on enabled periods
  const availableUnits = getAvailableDurationUnits(config)
  const defaultUnit = getDefaultDurationUnit(config)
  const hasSingleUnit = availableUnits.length === 1
  const hasSinglePeriod = enabledPeriodTypes.length === 1

  // Auto-select default period and unit if only one choice
  const effectiveMinUnit = config.minDurationUnit || defaultUnit
  const effectiveMaxUnit = config.maxDurationUnit || defaultUnit
  const effectiveDefaultPeriod = hasSinglePeriod
    ? enabledPeriodTypes[0]
    : config.defaultPeriodType

  // Unit display component - text if single option, select if multiple
  const UnitSelector = ({
    value,
    onChange,
  }: {
    value: DurationUnit
    onChange: (unit: DurationUnit) => void
  }) => {
    if (hasSingleUnit) {
      return (
        <Text fontSize="sm" color="fg.muted" px={2} whiteSpace="nowrap">
          {t(getDurationUnitLabelKey(availableUnits[0]))}
        </Text>
      )
    }

    return (
      <NativeSelectRoot size="sm" width="100px">
        <NativeSelectField
          value={value}
          onChange={(e) => onChange(e.target.value as DurationUnit)}
        >
          {availableUnits.map((unit) => (
            <option key={unit} value={unit}>
              {t(getDurationUnitLabelKey(unit))}
            </option>
          ))}
        </NativeSelectField>
      </NativeSelectRoot>
    )
  }

  return (
    <>
      <Box>
        <VStack gap={4} align="stretch">
          {/* Default period - only show in simple pricing mode and if multiple periods are enabled */}
          {showDefaultPeriod && !hasSinglePeriod && (
            <Field label={t('pooling.material.periodConfig.defaultPeriod')}>
              <NativeSelectRoot size="sm" width="200px">
                <NativeSelectField
                  value={effectiveDefaultPeriod || ''}
                  onChange={(e) => onDefaultPeriodChange(e.target.value)}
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
            </Field>
          )}

          {/* Min/Max duration */}
          {!hideDuration && (
            <Grid templateColumns="repeat(2, 1fr)" gap={4}>
              <GridItem>
                <Field label={t('pooling.material.periodConfig.minDuration')}>
                  <HStack gap={2}>
                    <NumberInputRoot
                      flex={1}
                      size="sm"
                      min={0}
                      value={config.minDuration?.toString() ?? ''}
                      onValueChange={(details) =>
                        onMinDurationChange(details.valueAsNumber || null)
                      }
                    >
                      <NumberInputField placeholder="Min" />
                    </NumberInputRoot>
                    <UnitSelector
                      value={effectiveMinUnit}
                      onChange={onMinDurationUnitChange}
                    />
                  </HStack>
                </Field>
              </GridItem>
              <GridItem>
                <Field label={t('pooling.material.periodConfig.maxDuration')}>
                  <HStack gap={2}>
                    <NumberInputRoot
                      flex={1}
                      size="sm"
                      min={0}
                      value={config.maxDuration?.toString() ?? ''}
                      onValueChange={(details) =>
                        onMaxDurationChange(details.valueAsNumber || null)
                      }
                    >
                      <NumberInputField placeholder="Max" />
                    </NumberInputRoot>
                    <UnitSelector
                      value={effectiveMaxUnit}
                      onChange={onMaxDurationUnitChange}
                    />
                  </HStack>
                </Field>
              </GridItem>
            </Grid>
          )}
        </VStack>
      </Box>
    </>
  )
}

function MaterialGlobalSecurityDepositFields() {
  const { t } = useTranslation()
  const { control } = useFormContext<EditMaterialFormFormValues>()

  return (
    <Controller
      name="securityDepositInCents"
      control={control}
      render={({ field: { value, onChange, onBlur } }) => {
        const eurosWhole =
          typeof value === 'number' && Number.isFinite(value)
            ? Math.round(value / 100)
            : null
        const eurosStr = eurosWhole === null ? '' : String(eurosWhole)

        return (
          <Field
            label={t(
              'pooling.form.conditions.bookingDocument.securityDeposit.label'
            )}
            helperText={t(
              'pooling.form.conditions.bookingDocument.securityDeposit.helper'
            )}
          >
            <NumberInputRoot
              size="sm"
              min={0}
              step={1}
              value={eurosStr}
              onValueChange={(details) => {
                const raw = details.value
                if (raw === '' || raw === undefined) {
                  onChange(null)
                  return
                }
                const n = details.valueAsNumber
                if (Number.isNaN(n) || n < 0) {
                  onChange(null)
                  return
                }
                onChange(Math.round(n) * 100)
              }}
              maxW="200px"
              borderRadius="l2"
              overflow="hidden"
            >
              <InputGroup
                endElement={
                  <Box marginRight={3} fontSize="xs">
                    €
                  </Box>
                }
              >
                <NumberInputField onBlur={onBlur} />
              </InputGroup>
            </NumberInputRoot>
          </Field>
        )
      }}
    />
  )
}

// ============================================
// MAIN COMPONENT
// ============================================

export const PeriodConfigForm = ({
  scope,
  communityId,
  showPricingModeToggle = false,
  currencySymbol = '€',
  isSimpleMode = false,
  hideDuration = false,
  onlyDuration = false,
}: PeriodConfigFormProps) => {
  const { t } = useTranslation()
  const auth = useAuth()

  // Get store state and actions based on scope
  const store = usePeriodConfigStore()
  const actions = usePeriodConfigActions()

  // Determine which config to use
  const isGlobal = scope === 'global'
  const config: PeriodConfig = isGlobal
    ? store.globalConfig
    : (store.communityOverrides[communityId!]?.config ?? store.globalConfig)

  const pricingMode = isGlobal
    ? store.globalPricingMode
    : (store.communityOverrides[communityId!]?.pricingMode ?? 'simple')

  const simplePrice = isGlobal
    ? store.globalSimplePrice
    : (store.communityOverrides[communityId!]?.simplePrice ?? 0)

  const simplePricePeriodType = isGlobal
    ? store.globalSimplePricePeriodType
    : RentalPeriodType.Day // Community override uses global for now

  const simpleMinDuration = isGlobal ? store.globalSimpleMinDuration : null // Community override uses global for now

  const simpleMaxDuration = isGlobal ? store.globalSimpleMaxDuration : null // Community override uses global for now

  const validationErrors: ValidationError[] = isGlobal
    ? store.globalValidationErrors
    : (store.communityValidationErrors[communityId!] ?? [])

  // Actions wrappers
  const handlePricingModeChange = (mode: 'simple' | 'periods') => {
    if (isGlobal) {
      actions.setGlobalPricingMode(mode)
    } else if (communityId) {
      actions.setCommunityPricingMode(communityId, mode)
    }
  }

  const handleSimplePriceChange = (price: number) => {
    if (isGlobal) {
      actions.setGlobalSimplePrice(price)
    } else if (communityId) {
      actions.setCommunitySimplePrice(communityId, price)
    }
  }

  const handleSimplePricePeriodTypeChange = (periodType: RentalPeriodType) => {
    if (isGlobal) {
      actions.setGlobalSimplePricePeriodType(periodType)
    }
  }

  const handleSimpleMinDurationChange = (value: number | null) => {
    if (isGlobal) {
      actions.setGlobalSimpleMinDuration(value)
    }
  }

  const handleSimpleMaxDurationChange = (value: number | null) => {
    if (isGlobal) {
      actions.setGlobalSimpleMaxDuration(value)
    }
  }

  const handleDefaultPeriodChange = (periodType: string) => {
    const normalized = periodType
      ? (periodType.toUpperCase() as RentalPeriodType)
      : null
    if (isGlobal) {
      actions.setGlobalDefaultPeriod(normalized)
    } else if (communityId) {
      actions.setCommunityDefaultPeriod(communityId, normalized)
    }
  }

  const handleMinDurationChange = (value: number | null) => {
    if (isGlobal) {
      actions.setGlobalMinDuration(value)
    } else if (communityId) {
      actions.setCommunityMinDuration(communityId, value)
    }
  }

  const handleMinDurationUnitChange = (unit: DurationUnit) => {
    if (isGlobal) {
      actions.setGlobalMinDurationUnit(unit)
    } else if (communityId) {
      actions.setCommunityMinDurationUnit(communityId, unit)
    }
  }

  const handleMaxDurationChange = (value: number | null) => {
    if (isGlobal) {
      actions.setGlobalMaxDuration(value)
    } else if (communityId) {
      actions.setCommunityMaxDuration(communityId, value)
    }
  }

  const handleMaxDurationUnitChange = (unit: DurationUnit) => {
    if (isGlobal) {
      actions.setGlobalMaxDurationUnit(unit)
    } else if (communityId) {
      actions.setCommunityMaxDurationUnit(communityId, unit)
    }
  }

  const handlePeriodToggle = (
    periodType: RentalPeriodType,
    enabled: boolean
  ) => {
    if (isGlobal) {
      actions.toggleGlobalPeriod(periodType, enabled)
    } else if (communityId) {
      actions.toggleCommunityPeriod(communityId, periodType, enabled)
    }
  }

  const handlePeriodPriceChange = (
    periodType: RentalPeriodType,
    price: number | null
  ) => {
    if (isGlobal) {
      actions.setGlobalPeriodPrice(periodType, price)
    } else if (communityId) {
      actions.setCommunityPeriodPrice(communityId, periodType, price)
    }
  }

  const handleWeekendModeChange = (mode: WeekendMode) => {
    if (isGlobal) {
      actions.setGlobalWeekendMode(mode)
    } else if (communityId) {
      actions.setCommunityWeekendMode(communityId, mode)
    }
  }

  const handleWeekModeChange = (mode: WeekMode) => {
    if (isGlobal) {
      actions.setGlobalWeekMode(mode)
    } else if (communityId) {
      actions.setCommunityWeekMode(communityId, mode)
    }
  }

  const handleDayAmplitudeChange = (amplitude: DayAmplitude) => {
    if (isGlobal) {
      actions.setGlobalDayAmplitude(amplitude)
    } else if (communityId) {
      actions.setCommunityDayAmplitude(communityId, amplitude)
    }
  }

  // Computed values
  const enabledPeriodTypes = getEnabledPeriodTypes(config)
  const amplitudeInHours = getAmplitudeInHours(config.dayAmplitude)
  const isHourOrHalfDayEnabled = config.periods.some(
    (p) =>
      (p.periodType === RentalPeriodType.Hour ||
        p.periodType === RentalPeriodType.HalfDay) &&
      p.enabled
  )
  const isHourEnabled = config.periods.some(
    (p) => p.periodType === RentalPeriodType.Hour && p.enabled
  )
  const halfDayDisabled = amplitudeInHours <= 4

  // Separate period-specific errors from global errors
  const periodErrors = validationErrors.filter((e) => !!e.periodType)
  const globalErrors = validationErrors.filter(
    (e) => !e.periodType && e.code !== 'MISSING_PRICE'
  )

  // Get error for a specific period type
  const getPeriodError = (periodType: RentalPeriodType) =>
    periodErrors.find((e) => e.periodType === periodType) || null

  return (
    <VStack gap={4} align="stretch">
      {/* Pricing mode toggle */}
      {showPricingModeToggle && !onlyDuration && (
        <RadioGroup.Root
          value={pricingMode}
          onValueChange={(e) =>
            handlePricingModeChange(e.value as 'simple' | 'periods')
          }
          size="sm"
        >
          <HStack gap={4}>
            <RadioGroup.Item value="simple">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText fontSize="sm">
                {t('pooling.form.conditions.pricingMode.simple')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
            <RadioGroup.Item value="periods">
              <RadioGroup.ItemHiddenInput />
              <RadioGroup.ItemIndicator />
              <RadioGroup.ItemText fontSize="sm">
                {t('pooling.form.conditions.pricingMode.periods')}
              </RadioGroup.ItemText>
            </RadioGroup.Item>
          </HStack>
        </RadioGroup.Root>
      )}

      {/* Simple price mode */}
      {(pricingMode === 'simple' || isSimpleMode) && (
        <VStack gap={4} align="stretch">
          {!onlyDuration && (showPricingModeToggle || isSimpleMode) && (
            <Box>
              {/* Price with period selector */}
              <Field
                label={t(
                  'pooling.form.conditions.communityOverrides.customPrice'
                )}
              >
                <HStack gap={0}>
                  <NumberInputRoot
                    width="100px"
                    onValueChange={(e: { valueAsNumber: number }) => {
                      // Allow 0 as a valid price (free)
                      const price = isNaN(e.valueAsNumber) ? 0 : e.valueAsNumber
                      handleSimplePriceChange(price)
                    }}
                    value={
                      simplePrice !== null && simplePrice !== undefined
                        ? simplePrice.toString()
                        : '0'
                    }
                    min={0}
                    step={0.01}
                    size="sm"
                  >
                    <InputGroup
                      endElement={
                        <Box marginRight={3} fontSize="xs">
                          {currencySymbol}
                        </Box>
                      }
                    >
                      <NumberInputField borderRightRadius={0} />
                    </InputGroup>
                  </NumberInputRoot>

                  <NativeSelectRoot size="sm" width="auto">
                    <NativeSelectField
                      value={simplePricePeriodType}
                      onChange={(e) =>
                        handleSimplePricePeriodTypeChange(
                          e.target.value as RentalPeriodType
                        )
                      }
                      borderLeftRadius={0}
                    >
                      <option value={RentalPeriodType.Hour}>
                        {t('pooling.material.periodConfig.perPeriod.hour')}
                      </option>
                      <option value={RentalPeriodType.Day}>
                        {t('pooling.material.periodConfig.perPeriod.day')}
                      </option>
                      <option value={RentalPeriodType.Month}>
                        {t('pooling.material.periodConfig.perPeriod.month')}
                      </option>
                      <option value={RentalPeriodType.Year}>
                        {t('pooling.material.periodConfig.perPeriod.year')}
                      </option>
                    </NativeSelectField>
                  </NativeSelectRoot>
                </HStack>
              </Field>
            </Box>
          )}

          {/* Free material message */}
          {!onlyDuration && simplePrice === 0 && (
            <HStack
              px={3}
              py={1.5}
              bgColor="green.50"
              color="green.700"
              _dark={{ bgColor: 'green.900/30', color: 'green.300' }}
              rounded="lg"
              gap={2}
              display="inline-flex"
              alignSelf="flex-start"
            >
              <FaThumbsUp size="13" />
              <Text fontSize="xs" fontWeight="medium">
                {t('pooling.form.price.freeYouAreAwesome', {
                  context: auth.user?.gender,
                })}
              </Text>
            </HStack>
          )}
          {!onlyDuration && isGlobal && <MaterialGlobalSecurityDepositFields />}
        </VStack>
      )}

      {/* Period pricing mode */}
      {(pricingMode === 'periods' || !showPricingModeToggle) &&
        !isSimpleMode && (
          <>
            {!onlyDuration && (
              <>
                {/* Description */}
                <Text fontSize="sm" color="fg.muted">
                  {t('pooling.material.periodConfig.description')}
                </Text>

                {/* Global validation errors only (non-period specific) */}
                {globalErrors.length > 0 && (
                  <Box
                    p={3}
                    bg="red.50"
                    _dark={{ bg: 'red.900/20', borderColor: 'red.800' }}
                    borderRadius="md"
                    border="1px solid"
                    borderColor="red.200"
                  >
                    {globalErrors.map((error, index) => (
                      <Text
                        key={index}
                        fontSize="sm"
                        color="red.600"
                        _dark={{ color: 'red.400' }}
                      >
                        {t(getValidationErrorKey(error.code))}
                      </Text>
                    ))}
                  </Box>
                )}

                {/* Period list */}
                <VStack gap={3} align="stretch">
                  <Text fontSize="sm" fontWeight="medium">
                    {t('pooling.material.periodConfig.periods.title')}
                  </Text>

                  {ALL_PERIOD_TYPES.map((periodType) => {
                    const period = config.periods.find(
                      (p) => p.periodType === periodType
                    )
                    const isHalfDay = periodType === RentalPeriodType.HalfDay
                    const cardDisabled = isHalfDay && halfDayDisabled

                    return (
                      <PeriodCard
                        key={periodType}
                        periodType={periodType}
                        enabled={period?.enabled ?? false}
                        priceInEuros={period?.priceInEuros ?? null}
                        weekMode={period?.weekMode ?? null}
                        weekendMode={period?.weekendMode ?? null}
                        onToggle={(enabled) =>
                          handlePeriodToggle(periodType, enabled)
                        }
                        onPriceChange={(price) =>
                          handlePeriodPriceChange(periodType, price)
                        }
                        onWeekModeChange={handleWeekModeChange}
                        onWeekendModeChange={handleWeekendModeChange}
                        currencySymbol={currencySymbol}
                        error={getPeriodError(periodType)}
                        disabled={cardDisabled}
                        disabledReason={
                          cardDisabled
                            ? t(
                                'pooling.form.conditions.dayAmplitude.halfDayDisabled'
                              )
                            : undefined
                        }
                      />
                    )
                  })}

                  {/* Day amplitude section — visible when HOUR or HALF_DAY is enabled */}
                  {isHourOrHalfDayEnabled && (
                    <DayAmplitudeSection
                      dayAmplitude={config.dayAmplitude}
                      amplitudeInHours={amplitudeInHours}
                      onChange={handleDayAmplitudeChange}
                    />
                  )}
                </VStack>
              </>
            )}

            {/* Default period and duration settings */}
            {(enabledPeriodTypes.length > 0 || pricingMode === 'simple') &&
              (!hideDuration || onlyDuration) && (
                <DurationSettingsSection
                  config={
                    pricingMode === 'simple'
                      ? {
                          ...config,
                          minDuration: simpleMinDuration,
                          maxDuration: simpleMaxDuration,
                          minDurationUnit:
                            simplePricePeriodType as string as DurationUnit,
                          maxDurationUnit:
                            simplePricePeriodType as string as DurationUnit,
                        }
                      : config
                  }
                  enabledPeriodTypes={
                    pricingMode === 'simple'
                      ? [simplePricePeriodType]
                      : enabledPeriodTypes
                  }
                  showDefaultPeriod={!onlyDuration && pricingMode === 'simple'}
                  hideDuration={hideDuration && !onlyDuration}
                  onDefaultPeriodChange={handleDefaultPeriodChange}
                  onMinDurationChange={
                    pricingMode === 'simple'
                      ? handleSimpleMinDurationChange
                      : handleMinDurationChange
                  }
                  onMinDurationUnitChange={handleMinDurationUnitChange}
                  onMaxDurationChange={
                    pricingMode === 'simple'
                      ? handleSimpleMaxDurationChange
                      : handleMaxDurationChange
                  }
                  onMaxDurationUnitChange={handleMaxDurationUnitChange}
                />
              )}

            {!onlyDuration && isGlobal && (
              <MaterialGlobalSecurityDepositFields />
            )}
          </>
        )}
    </VStack>
  )
}
