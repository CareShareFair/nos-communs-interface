import { chakra, HStack, IconButton } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuMinus, LuPlus } from 'react-icons/lu'

import { useVariantCellQuantity } from './useVariantCellQuantity'

type Props = {
  label: string
  quantity: number
  /** Free units of the combination. */
  cap: number
  loading: boolean
  onQuantityChange: (quantity: number) => void
}

/**
 * − quantity + for one line of the variant list (COM-247), always shown, at a fixed width so
 * the lines line up. The field is typed (clamped to the free units) or stepped (arrow keys,
 * or press and hold the buttons), like a cell of the grid.
 */
export function VariantQuantityStepper({
  label,
  quantity,
  cap,
  loading,
  onQuantityChange,
}: Props) {
  const { t } = useTranslation()
  const {
    value,
    canIncrement,
    canDecrement,
    commitCleared,
    minusHold,
    plusHold,
    handleChange,
    handleKeyDown,
  } = useVariantCellQuantity({ quantity, cap, loading, onQuantityChange })

  const button = {
    size: 'xs',
    variant: 'ghost',
    borderRadius: 'full',
  } as const

  return (
    <HStack
      gap="0"
      flexShrink={0}
      borderWidth="1px"
      borderRadius="full"
      bg="bg.panel"
      p="0.5"
      // A click here must not also reach the line, which adds one on click.
      onClick={(event) => event.stopPropagation()}
    >
      <IconButton
        {...button}
        aria-label={t('pooling.show.variants.decrement', { label })}
        aria-disabled={!canDecrement || undefined}
        opacity={canDecrement ? 1 : 0.4}
        {...minusHold}
      >
        <LuMinus />
      </IconButton>
      <chakra.input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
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
        onFocus={(event) => event.currentTarget.select()}
        onBlur={commitCleared}
        w="9"
        p="0"
        bg="transparent"
        border="none"
        borderRadius="sm"
        textAlign="center"
        fontWeight="bold"
        fontVariantNumeric="tabular-nums"
        color={quantity > 0 ? 'fg' : 'fg.muted'}
        focusRing="outside"
      />
      <IconButton
        {...button}
        aria-label={t('pooling.show.variants.increment', { label })}
        aria-disabled={!canIncrement || undefined}
        opacity={canIncrement ? 1 : 0.4}
        {...plusHold}
      >
        <LuPlus />
      </IconButton>
    </HStack>
  )
}
