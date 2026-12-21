import { Checkbox, HStack, RadioGroup, Text } from '@chakra-ui/react'
import { type ReactNode, useEffect, useRef } from 'react'

/** Label and counter of a facet value; the counter is left out while unknown. */
const FacetLabel = ({
  label,
  count,
}: {
  label: ReactNode
  count?: number | null
}) => (
  <HStack as="span" flex="1" justify="space-between" align="start" gap={2}>
    <Text as="span">{label}</Text>
    {typeof count === 'number' && (
      <Text
        as="span"
        textStyle="sm"
        color="fg.muted"
        fontVariantNumeric="tabular-nums"
      >
        {count}
      </Text>
    )}
  </HStack>
)

/**
 * The square mark of every facet value, radio or checkbox alike (as in the prototype): a thick
 * border, filled with the brand colour when picked, a paler fill for a picked sub-category.
 */
const facetMark = {
  boxSize: '18px',
  rounded: 'sm',
  borderWidth: '2px',
  borderColor: 'fg',
  bg: 'bg.panel',
  color: 'brand.contrast',
  _checked: { bg: 'brand.solid', borderColor: 'fg', color: 'brand.contrast' },
  _indeterminate: { bg: 'brand.subtle', borderColor: 'fg', color: 'fg' },
} as const

const facetItem = {
  width: 'full',
  minH: '11',
  gap: 2.5,
  alignItems: 'center',
  cursor: 'pointer',
  textStyle: 'sm',
} as const

type FacetCheckboxProps = {
  label: string
  count?: number | null
  checked: boolean | 'indeterminate'
  onToggle: () => void
}

/**
 * A facet value with its counter, as a full-width checkbox (≥ 44 px target). "Indeterminate"
 * (a picked sub-category) is also set on the native input: the underlying state machine only
 * syncs it on change, so a mixed state present at mount would not be announced.
 */
export const FacetCheckbox = ({
  label,
  count,
  checked,
  onToggle,
}: FacetCheckboxProps) => {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (input.current) {
      input.current.indeterminate = checked === 'indeterminate'
    }
  }, [checked])

  return (
    <Checkbox.Root
      checked={checked}
      onCheckedChange={onToggle}
      colorPalette="brand"
      {...facetItem}
    >
      <Checkbox.HiddenInput ref={input} />
      <Checkbox.Control {...facetMark}>
        <Checkbox.Indicator boxSize="3" />
      </Checkbox.Control>
      <Checkbox.Label flex="1" fontWeight="normal" textStyle="sm">
        <FacetLabel label={label} count={count} />
      </Checkbox.Label>
    </Checkbox.Root>
  )
}

/** A facet value with its counter, as a radio of the enclosing `RadioGroup.Root`. */
export const FacetRadio = ({
  value,
  label,
  count,
}: {
  value: string
  label: ReactNode
  count?: number | null
}) => (
  <RadioGroup.Item value={value} {...facetItem} fontWeight="normal">
    <RadioGroup.ItemHiddenInput />
    <RadioGroup.ItemIndicator
      {...facetMark}
      css={{ '& .dot': { display: 'none' } }}
    />
    <RadioGroup.ItemText flex="1" textStyle="sm">
      <FacetLabel label={label} count={count} />
    </RadioGroup.ItemText>
  </RadioGroup.Item>
)
