import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useFormContext } from 'react-hook-form'
import { vi } from 'vitest'

import type { EditMaterialFormFormValues } from '../../../types'
import { renderWithForm } from '../../__tests__/formTestUtils'
import type { ImageNode } from '../variantImagesUtils'
import type { VariantAxisDraft } from '../variantsFormUtils'
import { VariantStockGrid } from '../VariantStockGrid'
import { combinationKey } from '../variantStockUtils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string, opts?: Record<string, unknown>) =>
      opts ? `${k}(${Object.values(opts).join('|')})` : k,
  }),
}))

const setValueOnImage = vi.fn().mockResolvedValue(true)
const removeValueFromImage = vi.fn().mockResolvedValue(true)

vi.mock('../useTagImageVariant', () => ({
  useTagImageVariant: () => ({
    setValueOnImage,
    removeValueFromImage,
    loading: false,
  }),
}))

beforeAll(() => {
  // jsdom has no ResizeObserver; the photo popover's positioning needs one.
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const color: VariantAxisDraft = {
  axisId: 'color',
  name: 'Couleur',
  values: [
    { valueId: 'red', label: 'Rouge' },
    { valueId: 'blue', label: 'Bleu' },
  ],
}
const size: VariantAxisDraft = {
  axisId: 'size',
  name: 'Taille',
  values: [
    { valueId: 's', label: 'S' },
    { valueId: 'm', label: 'M' },
  ],
}

let stock: EditMaterialFormFormValues['variantStock']

/**
 * Exposes the form's variantStock to the assertions; the grid writes it
 * once the edits stop (see useVariantStockDraft).
 */
function StockSpy() {
  const { watch } = useFormContext<EditMaterialFormFormValues>()
  stock = watch('variantStock')
  return null
}

const renderGrid = (
  axes: VariantAxisDraft[],
  variantStock: Record<string, number> = {},
  images: ImageNode[] = []
) =>
  renderWithForm(
    <>
      <VariantStockGrid axes={axes} images={images} />
      <StockSpy />
    </>,
    { variantAxes: axes, variantStock }
  )

const cell = (row: string, column: string) =>
  screen.getByLabelText(`pooling.form.variants.stock.cell(${row}|${column})`)

const footerCells = () =>
  within(
    screen
      .getByText('pooling.form.variants.stock.columnTotals(Taille)')
      .closest('tr') as HTMLElement
  )
    .getAllByRole('cell')
    .map((node) => node.textContent)

describe('VariantStockGrid', () => {
  it('renders a 2×2 matrix with the second axis as columns', () => {
    renderGrid([color, size])
    expect(
      screen.getByText('pooling.form.variants.stock.corner(Couleur|Taille)')
    ).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'S' })).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'M' })).toBeInTheDocument()
    expect(screen.getByText('Rouge')).toBeInTheDocument()
    expect(screen.getByText('Bleu')).toBeInTheDocument()
    expect(cell('Rouge', 'S')).toHaveValue('')
    expect(cell('Rouge', 'S')).toHaveAttribute('placeholder', '–')
  })

  it('sets the combination key when a quantity is typed', async () => {
    renderGrid([color, size])
    await userEvent.type(cell('Rouge', 'S'), '3')
    await waitFor(() =>
      expect(stock).toEqual({ [combinationKey(['Rouge', 'S'])]: 3 })
    )
  })

  it('removes the key when the cell is cleared', async () => {
    const key = combinationKey(['Bleu', 'M'])
    renderGrid([color, size], { [key]: 4 })
    expect(cell('Bleu', 'M')).toHaveValue('4')
    await userEvent.clear(cell('Bleu', 'M'))
    await waitFor(() => expect(stock).toEqual({}))
  })

  it('sets 0 when decrementing an empty cell', async () => {
    renderGrid([color, size])
    const [decrement] = within(
      cell('Rouge', 'M').parentElement as HTMLElement
    ).getAllByRole('button')
    expect(decrement).toBeEnabled()
    await userEvent.click(decrement)
    await waitFor(() =>
      expect(stock).toEqual({ [combinationKey(['Rouge', 'M'])]: 0 })
    )
  })

  it('updates row, column and grand totals', async () => {
    renderGrid([color, size], {
      [combinationKey(['Rouge', 'S'])]: 2,
      [combinationKey(['Bleu', 'S'])]: 1,
    })
    expect(
      screen.getByText('pooling.form.variants.stock.total(3)')
    ).toBeInTheDocument()
    expect(footerCells()).toEqual([
      'pooling.form.variants.stock.columnTotals(Taille)',
      '3',
      '0',
      '3',
    ])

    await userEvent.type(cell('Bleu', 'M'), '5')
    expect(
      screen.getByText('pooling.form.variants.stock.total(8)')
    ).toBeInTheDocument()
    expect(footerCells()).toEqual([
      'pooling.form.variants.stock.columnTotals(Taille)',
      '3',
      '5',
      '8',
    ])
    const blueRow = screen.getByText('Bleu').closest('tr') as HTMLElement
    expect(within(blueRow).getAllByRole('cell').at(-1)).toHaveTextContent('6')
  })

  it('renders one axis as a list without footer', async () => {
    const dimension: VariantAxisDraft = {
      axisId: 'dim',
      name: 'Dimension',
      values: [
        { valueId: 'd3', label: '3×3' },
        { valueId: 'd6', label: '3×6' },
      ],
    }
    renderGrid([dimension])
    expect(screen.queryByRole('columnheader')).not.toBeInTheDocument()
    expect(
      screen.queryByText(/pooling\.form\.variants\.stock\.columnTotals/)
    ).not.toBeInTheDocument()
    const input = screen.getByLabelText('3×6')
    await userEvent.type(input, '2')
    await waitFor(() => expect(stock).toEqual({ [combinationKey(['3×6'])]: 2 }))
    expect(
      screen.getAllByText('pooling.form.variants.stock.total(2)').length
    ).toBeGreaterThan(0)
  })

  describe('value photos', () => {
    const photo = (
      id: string,
      position: number,
      valueIds: string[]
    ): ImageNode => ({
      id,
      position,
      contentUrl: `/${id}.jpg`,
      variantValues: {
        edges: valueIds.map((valueId) => ({ node: { id: valueId } })),
      },
    })
    const photos = [
      photo('p1', 0, ['red', 's']),
      photo('p2', 1, []),
      photo('p3', 2, ['red']),
    ]
    const tile = (index: number) =>
      screen.getByRole('button', {
        name: `pooling.form.variants.photo.tile(${index})`,
      })

    beforeEach(() => {
      setValueOnImage.mockClear()
      removeValueFromImage.mockClear()
    })

    async function openPicker(label: string) {
      const user = userEvent.setup()
      renderGrid([color, size], {}, photos)
      await user.click(
        screen.getByRole('button', {
          name: `pooling.form.variants.photo.pick(${label})`,
        })
      )
      return user
    }

    it('highlights every photo tagged with the value', async () => {
      await openPicker('Rouge')
      expect(
        screen.getByText('pooling.form.variants.photo.pickTitle(Rouge)')
      ).toBeInTheDocument()
      expect(
        screen.getByText('pooling.form.variants.photo.thumbnailHint')
      ).toBeInTheDocument()
      expect(tile(1)).toHaveAttribute('aria-pressed', 'true')
      expect(tile(2)).toHaveAttribute('aria-pressed', 'false')
      expect(tile(3)).toHaveAttribute('aria-pressed', 'true')
    })

    it('adds the value to an untagged photo without touching the others', async () => {
      const user = await openPicker('Rouge')
      await user.click(tile(2))
      expect(setValueOnImage).toHaveBeenCalledTimes(1)
      expect(setValueOnImage).toHaveBeenCalledWith('p2', 'color', 'red')
      expect(removeValueFromImage).not.toHaveBeenCalled()
    })

    it('removes the value from the clicked tagged photo only', async () => {
      const user = await openPicker('Rouge')
      await user.click(tile(3))
      expect(removeValueFromImage).toHaveBeenCalledTimes(1)
      expect(removeValueFromImage).toHaveBeenCalledWith('p3', 'red')
      expect(setValueOnImage).not.toHaveBeenCalled()
    })

    it('shows the empty gallery text when the material has no photo', async () => {
      const user = userEvent.setup()
      renderGrid([color, size])
      await user.click(
        screen.getByRole('button', {
          name: 'pooling.form.variants.photo.pick(Bleu)',
        })
      )
      expect(
        screen.getByText('pooling.form.variants.photo.noImages')
      ).toBeInTheDocument()
    })
  })
})
