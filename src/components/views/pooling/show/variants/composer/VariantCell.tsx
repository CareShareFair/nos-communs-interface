import { Box, chakra, IconButton, Text } from '@chakra-ui/react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { LuMinus, LuPlus } from 'react-icons/lu'

import type { VariantCombinationAvailability } from '../materialVariantsUtils'
import { cellCap, cellState, type VariantCellState } from '../variantGridUtils'
import { useVariantCellQuantity } from './useVariantCellQuantity'
import { VariantCellPlaceholder } from './VariantCellPlaceholder'

type Props = {
  /** Undefined when the combination does not exist. */
  combo?: VariantCombinationAvailability
  label: string
  quantity: number
  active: boolean
  hasDates: boolean
  /** New figures loading: the cap may be stale, so nothing can be added. */
  loading?: boolean
  onActivate: () => void
  onQuantityChange: (quantity: number) => void
}

type PickableState = Exclude<VariantCellState, 'missing' | 'soldOut'>

const chrome: Record<PickableState, Record<string, string>> = {
  empty: { bg: 'bg.subtle', borderColor: 'border', color: 'fg.muted' },
  selected: {
    bg: 'brand.subtle',
    borderColor: 'brand.solid',
    color: 'brand.fg',
  },
  over: { bg: 'red.subtle', borderColor: 'red.solid', color: 'red.fg' },
}

const selectSoon = (input: HTMLInputElement | null) =>
  // After the click's own caret placement and the new value's render.
  requestAnimationFrame(() => {
    if (input && document.activeElement === input) input.select()
  })

/**
 * One combination of the variant grid (COM-247). The quantity is a numeric
 * field: type it (clamped to the free units) or step it. A click on an
 * empty cell picks one unit; the active cell gets − / + steppers. Keyboard:
 * Tab to the field, type, ArrowUp/+ and ArrowDown/- step. Compact enough
 * for a narrow column: the full figures are in the field's label.
 */
export function VariantCell({
  combo,
  label,
  quantity,
  active,
  hasDates,
  loading = false,
  onActivate,
  onQuantityChange,
}: Props) {
  const { t } = useTranslation()
  const inputRef = useRef<HTMLInputElement>(null)
  // Whether the press that ends in a click started on an inactive cell.
  const pickOnClick = useRef(false)
  const state = cellState(combo, quantity, hasDates)
  const cap = combo ? cellCap(combo, hasDates) : 0
  const {
    value,
    canIncrement,
    canDecrement,
    increment,
    commitCleared,
    minusHold,
    plusHold,
    handleChange,
    handleKeyDown,
  } = useVariantCellQuantity({ quantity, cap, loading, onQuantityChange })
  // An empty cell not yet picked shows a + instead of its 0 (a click adds one).
  const pickable = state === 'empty' && !active && canIncrement

  if (state === 'missing' || state === 'soldOut') {
    return <VariantCellPlaceholder state={state} label={label} />
  }

  const handleClick = () => {
    if (!pickOnClick.current) return
    pickOnClick.current = false
    if (quantity === 0) increment()
    const input = inputRef.current
    if (input && document.activeElement !== input) input.focus()
    selectSoon(input)
  }

  const stepper = {
    size: '2xs',
    variant: 'outline',
    position: 'absolute',
    top: '0.5',
    zIndex: 1,
    bg: 'bg.panel',
    borderRadius: 'full',
  } as const

  return (
    // The steppers sit over the cell box, beside (not inside) it, so the
    // active cell keeps the width of its grid column.
    <Box position="relative" minW={0}>
      <Box
        w="full"
        minW={0}
        minH="16"
        display="flex"
        flexDirection="column"
        alignItems="center"
        justifyContent="center"
        px="1"
        pt={active ? '6' : '0'}
        borderRadius="md"
        borderWidth={active ? '2px' : '1px'}
        borderStyle="solid"
        {...chrome[state]}
        {...(active && state === 'empty' && { borderColor: 'fg' })}
        position="relative"
        cursor="pointer"
        _hover={pickable ? { borderColor: 'brand.solid' } : undefined}
        data-state={state}
        onPointerDown={() => {
          pickOnClick.current = !active
        }}
        onClick={handleClick}
      >
        <chakra.input
          ref={inputRef}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          // A spin button: typed, or stepped with the arrow keys.
          role="spinbutton"
          aria-valuemin={0}
          aria-valuemax={cap}
          aria-valuenow={quantity}
          aria-label={t('pooling.show.variants.cellLabel', {
            label,
            qty: quantity,
            cap,
          })}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={(event) => {
            if (!active) onActivate()
            event.currentTarget.select()
          }}
          onBlur={commitCleared}
          w="full"
          minW={0}
          p="0"
          bg="transparent"
          border="none"
          borderRadius="sm"
          color="inherit"
          textAlign="center"
          fontWeight="bold"
          fontSize="lg"
          lineHeight="1.1"
          cursor={pickable ? 'pointer' : 'text'}
          opacity={pickable ? 0 : 1}
          focusRing="outside"
        />
        {pickable && (
          <Box
            aria-hidden
            position="absolute"
            inset="0"
            display="flex"
            alignItems="center"
            justifyContent="center"
            pb="3.5"
            color="brand.fg"
            fontSize="xl"
            pointerEvents="none"
            data-testid="variant-cell-plus"
          >
            <LuPlus />
          </Box>
        )}
        <Text fontSize="2xs" opacity={0.8} whiteSpace="nowrap" aria-hidden>
          {t('pooling.show.variants.cellAvailable', { cap })}
        </Text>
      </Box>
      {active && (
        <>
          <IconButton
            {...stepper}
            left="0.5"
            aria-label={t('pooling.show.variants.decrement', { label })}
            aria-disabled={!canDecrement || undefined}
            {...minusHold}
          >
            <LuMinus />
          </IconButton>
          <IconButton
            {...stepper}
            right="0.5"
            aria-label={t('pooling.show.variants.increment', { label })}
            aria-disabled={!canIncrement || undefined}
            {...plusHold}
          >
            <LuPlus />
          </IconButton>
        </>
      )}
    </Box>
  )
}
