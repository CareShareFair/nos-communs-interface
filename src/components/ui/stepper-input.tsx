import {
  HStack,
  IconButton,
  NumberInput,
  useNumberInputContext,
} from '@chakra-ui/react'
import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { LuMinus, LuPlus } from 'react-icons/lu'

import { useHoldRepeat } from '@/hooks/useHoldRepeat'

export interface StepperInputProps extends NumberInput.RootProps {
  label?: React.ReactNode
  /** When true, shows red border on the input (e.g. partial availability) */
  invalid?: boolean
  /** Smaller triggers and input, for dense grids */
  compact?: boolean
  /** Passed to the input, e.g. `placeholder` or `aria-label` */
  inputProps?: NumberInput.InputProps
}

type StepTriggerProps = {
  direction: 1 | -1
  size: 'xs' | 'sm'
  label: string
  min: number
  max: number
  step: number
  disabled: boolean
}

/**
 * A − / + button with the accelerating press-and-hold (`useHoldRepeat`),
 * in place of Zag's triggers and their own spin: one behaviour for every
 * stepper, and no double steps.
 */
function StepTrigger({
  direction,
  size,
  label,
  min,
  max,
  step,
  disabled,
}: StepTriggerProps) {
  const api = useNumberInputContext()
  const current = api.valueAsNumber
  const empty = Number.isNaN(current)
  const bound = direction > 0 ? max : min
  const atBound = !empty && (direction > 0 ? current >= max : current <= min)
  const clamp = (value: number) => Math.min(max, Math.max(min, value))
  const hold = useHoldRepeat({
    disabled: disabled || atBound,
    onStep: (amount) => {
      // An empty field steps from 0 (or the nearest bound).
      const next = clamp(
        (empty ? clamp(0) : current) + direction * amount * step
      )
      api.setValue(next)
      return next !== bound
    },
  })

  return (
    <IconButton
      variant="outline"
      size={size}
      aria-label={label}
      // Like Zag's triggers: the field's arrow keys step from the keyboard.
      tabIndex={-1}
      aria-controls={api.getInputProps().id}
      // Not natively disabled: a button disabled mid-hold (at the bound)
      // never gets its release, so its next click would be swallowed. The
      // hold ignores a disabled trigger.
      aria-disabled={disabled || atBound || undefined}
      {...hold}
      onPointerDown={(event) => {
        // A mouse press keeps the focus on the field, as Zag's triggers did.
        if (event.pointerType === 'mouse') {
          event.preventDefault()
          api.focus()
        }
        hold.onPointerDown(event)
      }}
    >
      {direction > 0 ? <LuPlus /> : <LuMinus />}
    </IconButton>
  )
}

export const StepperInput = React.forwardRef<HTMLDivElement, StepperInputProps>(
  (props, ref) => {
    const {
      label,
      invalid,
      compact,
      inputProps,
      translations,
      onValueChange,
      ...rest
    } = props
    const { t } = useTranslation()
    const inputRef = React.useRef<HTMLInputElement>(null)
    const triggerSize = compact ? 'xs' : 'sm'
    const { min, max, step, allowOverflow, disabled, readOnly } = rest
    // Accessible names of the +/- buttons (Zag's default is English).
    const labels = {
      incrementLabel: t('form.stepper.increment'),
      decrementLabel: t('form.stepper.decrement'),
      ...translations,
    }
    const trigger = {
      size: triggerSize,
      min: min ?? Number.MIN_SAFE_INTEGER,
      max: max ?? Number.MAX_SAFE_INTEGER,
      step: step ?? 1,
      disabled: !!disabled || !!readOnly,
    } as const

    // A typed value over the max becomes the max right away (Zag only clamps
    // on blur); below the min is left to the blur, as it may be a prefix.
    const handleValueChange: NumberInput.RootProps['onValueChange'] = (
      details
    ) => {
      if (!allowOverflow && max !== undefined && details.valueAsNumber > max) {
        const value = String(max)
        // Controlled at the max already: the field would keep the typed text.
        if (inputRef.current) inputRef.current.value = value
        onValueChange?.({ value, valueAsNumber: max })
        return
      }
      onValueChange?.(details)
    }

    return (
      <NumberInput.Root
        {...rest}
        onValueChange={handleValueChange}
        translations={labels}
        unstyled
        ref={ref}
      >
        {label && <NumberInput.Label>{label}</NumberInput.Label>}
        <HStack gap={compact ? '1' : '2'}>
          <StepTrigger
            {...trigger}
            direction={-1}
            label={labels.decrementLabel}
          />
          <NumberInput.Input
            ref={inputRef}
            textAlign="center"
            fontSize={compact ? 'sm' : 'lg'}
            minW={compact ? '3ch' : '4ch'}
            maxW={compact ? '5ch' : '6ch'}
            borderWidth="1px"
            borderColor={invalid ? 'red.400' : 'border'}
            borderRadius="md"
            px="2"
            py="1"
            _focus={{
              outline: '2px solid',
              outlineColor: invalid ? 'red.400' : 'border.focused',
            }}
            {...(invalid && {
              _dark: { borderColor: 'red.500' },
            })}
            inputMode="numeric"
            pattern="[0-9]*"
            {...inputProps}
          />
          <StepTrigger
            {...trigger}
            direction={1}
            label={labels.incrementLabel}
          />
        </HStack>
      </NumberInput.Root>
    )
  }
)
