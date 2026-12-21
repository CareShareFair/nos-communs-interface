'use client'

import { For, SegmentGroup } from '@chakra-ui/react'
import * as React from 'react'

interface Item {
  value: string
  label: React.ReactNode
  disabled?: boolean
}

export interface SegmentedControlProps extends SegmentGroup.RootProps {
  items: Array<string | Item>
}

function normalize(items: Array<string | Item>): Item[] {
  return items.map((item) => {
    if (typeof item === 'string') return { value: item, label: item }
    return item
  })
}

export const SegmentedControl = React.forwardRef<
  HTMLDivElement,
  SegmentedControlProps
>((props, ref) => {
  const { items, ...rest } = props
  const data = React.useMemo(() => normalize(items), [items])

  return (
    <SegmentGroup.Root
      ref={ref}
      bg="bg.subtle"
      p="1"
      borderRadius="l2"
      style={
        {
          // The selected segment used to be a literal `--chakra-colors-yellow-400`, which is the
          // `brand.400` token's own fallback with the override stripped out: inside a network
          // that had chosen its colour the indicator stayed Communo yellow while the buttons and
          // tabs beside it followed.
          //
          // Still the variable rather than `bg="brand.400"` on the indicator, because this one
          // is what Chakra's segment-group recipe actually reads — a style prop competes with the
          // recipe's own background instead of feeding it. And still written out longhand rather
          // than as `var(--chakra-colors-brand-400)`, because Chakra emits a variable for a
          // semantic token only where a style prop uses it; in a raw CSS string that name
          // resolves to nothing.
          '--segment-indicator-bg':
            'var(--communo-brand-400, var(--chakra-colors-yellow-400))',
        } as React.CSSProperties
      }
      {...rest}
    >
      <SegmentGroup.Indicator borderRadius="l2" shadow="sm" />
      <For each={data}>
        {(item) => (
          <SegmentGroup.Item
            key={item.value}
            value={item.value}
            disabled={item.disabled}
            zIndex="1"
            px="4"
            py="1"
          >
            <SegmentGroup.ItemText
              _checked={{ color: 'gray.800' }}
              fontWeight="medium"
            >
              {item.label}
            </SegmentGroup.ItemText>
            <SegmentGroup.ItemHiddenInput />
          </SegmentGroup.Item>
        )}
      </For>
    </SegmentGroup.Root>
  )
})
