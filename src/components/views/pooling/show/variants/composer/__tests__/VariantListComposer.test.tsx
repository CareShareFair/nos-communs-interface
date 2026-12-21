import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: { label?: string; count?: number }) =>
      [key, options?.label, options?.count].filter((p) => p != null).join(':'),
  }),
}))

import type {
  VariantAxisView,
  VariantCombinationAvailability,
  VariantLineDraft,
} from '../../materialVariantsUtils'
import { buildVariantGrid } from '../../variantGridUtils'
import { VariantGridComposer } from '../VariantGridComposer'

const sizes: VariantAxisView = {
  id: 'size',
  name: 'Taille',
  colorsEnabled: false,
  values: [
    { id: 's33', label: '3 x 3 m', color: null },
    { id: 's36', label: '3 x 6 m', color: null },
    { id: 's48', label: '4 x 8 m', color: null },
    // Offered nowhere: no unit at all.
    { id: 's99', label: '9 x 9 m', color: null },
  ],
}

const combo = (
  id: string,
  stock: number,
  available: number | null = null
): VariantCombinationAvailability => ({
  key: id,
  valueIds: [id],
  labels: [id],
  stock,
  available,
})

const renderList = (
  lines: VariantLineDraft[] = [],
  onChange: (lines: VariantLineDraft[]) => void = () => {},
  hasDates = false
) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <h3 id="composer-heading">Faites votre sélection</h3>
      <VariantGridComposer
        grid={buildVariantGrid(
          [sizes],
          // 4 x 8 m: in stock, but every unit taken over the period.
          [combo('s33', 4, 3), combo('s36', 2, 2), combo('s48', 1, 0)]
        )}
        lines={lines}
        onChange={onChange}
        hasDates={hasDates}
        labelledBy="composer-heading"
      />
    </ChakraProvider>
  )

const lineOf = (label: string) =>
  screen
    .getAllByRole('listitem')
    .find((item) => within(item).queryByText(label) !== null)!

describe('VariantGridComposer with a single axis', () => {
  it('shows a list, not a one-column table', () => {
    renderList()

    expect(screen.queryByRole('table')).toBeNull()
    expect(
      screen.getByRole('list', { name: 'Faites votre sélection' })
    ).toBeInTheDocument()
  })

  it('gives each offered value a line with its stock and a stepper', () => {
    renderList()

    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    const line = lineOf('3 x 3 m')
    expect(
      within(line).getByText('pooling.show.variants.listInStock:4')
    ).toBeInTheDocument()
    expect(screen.queryByText('9 x 9 m')).toBeNull()
    expect(within(line).getByRole('spinbutton')).toHaveValue('0')
  })

  it('marks a value without free unit over the period as sold out, without stepper', () => {
    renderList([], () => {}, true)

    const line = lineOf('4 x 8 m')
    expect(line).toHaveAttribute('data-state', 'soldOut')
    expect(within(line).queryByRole('spinbutton')).toBeNull()
  })

  it('adds one unit when an untouched line is clicked', () => {
    const onChange = vi.fn()
    renderList([], onChange)

    fireEvent.click(lineOf('3 x 6 m'))

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange.mock.calls[0][0]).toEqual([
      expect.objectContaining({ key: 's36', quantity: 1 }),
    ])
  })

  it('highlights a picked line', () => {
    renderList([
      { key: 's33', valueIds: ['s33'], labels: ['3 x 3 m'], quantity: 2 },
    ] as VariantLineDraft[])

    const line = lineOf('3 x 3 m')
    expect(line).toHaveAttribute('data-state', 'selected')
    expect(within(line).getByRole('spinbutton')).toHaveValue('2')
  })
})
