import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

import type {
  VariantAxisView,
  VariantCombinationAvailability,
} from '../../materialVariantsUtils'
import { buildVariantGrid } from '../../variantGridUtils'
import { VariantGridComposer } from '../VariantGridComposer'

const combo = (valueIds: string[]): VariantCombinationAvailability => ({
  key: [...valueIds].sort().join('|'),
  valueIds,
  labels: valueIds,
  stock: 2,
  available: null,
})

const photoOf = (valueId: string) => ({
  node: {
    contentUrl: `/photo-${valueId}.jpg`,
    variantValues: {
      edges: [{ node: { id: `/api/variant_values/${valueId}` } }],
    },
  },
})

const renderGrid = (
  axes: VariantAxisView[],
  imageEdges?: Parameters<typeof VariantGridComposer>[0]['imageEdges']
) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <VariantGridComposer
        grid={buildVariantGrid(axes, [
          combo(['red', 's']),
          combo(['blue', 's']),
        ])}
        lines={[]}
        onChange={() => {}}
        hasDates={false}
        imageEdges={imageEdges}
      />
    </ChakraProvider>
  )

/** Background colours of the dots inside a header. */
const dotsIn = (header: HTMLElement) =>
  Array.from(header.querySelectorAll<HTMLElement>('span[aria-hidden]')).map(
    (dot) => dot.style.backgroundColor
  )

describe('VariantGridComposer colour badges', () => {
  const colors: VariantAxisView = {
    id: 'color',
    name: 'Couleur',
    colorsEnabled: true,
    values: [
      { id: 'red', label: 'Rouge', color: '#d73a4a' },
      // No colour yet: no dot.
      { id: 'blue', label: 'Bleu', color: null },
    ],
  }
  const sizes: VariantAxisView = {
    id: 'size',
    name: 'Taille',
    colorsEnabled: false,
    values: [{ id: 's', label: 'S', color: '#123456' }],
  }

  it('shows a dot before the row labels of an axis with badges on', () => {
    renderGrid([colors, sizes])

    const [red, blue] = screen.getAllByRole('rowheader')
    expect(red).toHaveTextContent('Rouge')
    expect(dotsIn(red)).toEqual(['rgb(215, 58, 74)'])
    expect(dotsIn(blue)).toEqual([])
    // The badges are off on the column axis: its stored colour stays hidden.
    const columns = screen.getAllByRole('columnheader')
    expect(dotsIn(columns[columns.length - 1])).toEqual([])
  })

  it('shows a dot before the column labels of an axis with badges on', () => {
    renderGrid([sizes, colors])

    const columns = screen
      .getAllByRole('columnheader')
      .filter((header) => header.textContent === 'Rouge')
    expect(columns).toHaveLength(1)
    expect(dotsIn(columns[0])).toEqual(['rgb(215, 58, 74)'])
  })
})

describe('VariantGridComposer row headers with photos', () => {
  const axis = (colorsEnabled: boolean): VariantAxisView => ({
    id: 'color',
    name: 'Couleur',
    colorsEnabled,
    values: [
      { id: 'red', label: 'Rouge', color: '#d73a4a' },
      { id: 'blue', label: 'Bleu', color: '#0000ff' },
    ],
  })
  const sizes: VariantAxisView = {
    id: 'size',
    name: 'Taille',
    colorsEnabled: false,
    values: [{ id: 's', label: 'S' }],
  }

  it('colour on + photo: larger photo with the colour dot on its corner and the label', () => {
    const { container } = renderGrid([axis(true), sizes], [photoOf('red')])

    const [red] = screen.getAllByRole('rowheader')
    expect(red).toHaveTextContent('Rouge')
    expect(red.querySelector('img')).toHaveAttribute('src', '/photo-red.jpg')
    expect(dotsIn(red)).toEqual(['rgb(215, 58, 74)'])
    expect(
      container.querySelectorAll('[data-testid="row-photo-dot"]')
    ).toHaveLength(1)
  })

  it('colour on, no photo: the colour dot and the colour name', () => {
    renderGrid([axis(true), sizes], [photoOf('red')])

    const blue = screen.getAllByRole('rowheader')[1]
    expect(blue.querySelector('img')).toBeNull()
    expect(blue).toHaveTextContent('Bleu')
    expect(dotsIn(blue)).toEqual(['rgb(0, 0, 255)'])
  })

  it('colour off: the photo and the label, no dot', () => {
    renderGrid([axis(false), sizes], [photoOf('red')])

    const [red, blue] = screen.getAllByRole('rowheader')
    expect(red.querySelector('img')).toHaveAttribute('src', '/photo-red.jpg')
    expect(red).toHaveTextContent('Rouge')
    expect(dotsIn(red)).toEqual([])
    expect(dotsIn(blue)).toEqual([])
  })
})

describe('VariantGridComposer scrolling', () => {
  const colors: VariantAxisView = {
    id: 'color',
    name: 'Couleur',
    colorsEnabled: false,
    values: [
      { id: 'red', label: 'Rouge' },
      { id: 'blue', label: 'Bleu' },
    ],
  }
  const sizes: VariantAxisView = {
    id: 'size',
    name: 'Taille',
    colorsEnabled: false,
    values: [{ id: 's', label: 'S' }],
  }

  it('wraps the table in a named, keyboard-scrollable region', () => {
    renderGrid([colors, sizes])

    const region = screen.getByRole('region', {
      name: 'pooling.show.variants.gridRegion',
    })
    expect(region).toHaveAttribute('tabindex', '0')
    expect(getComputedStyle(region).overflowX).toBe('auto')
    expect(region).toContainElement(screen.getByRole('table'))
  })

  it('pins the row headers to the left while the cells scroll', () => {
    renderGrid([colors, sizes])

    for (const header of screen.getAllByRole('rowheader')) {
      expect(getComputedStyle(header).position).toBe('sticky')
      expect(getComputedStyle(header).left).toBe('0px')
    }
  })
})

describe('VariantGridComposer table', () => {
  it('is named by the heading it is given (two axes: a single axis is a list)', () => {
    const axis: VariantAxisView = {
      id: 'size',
      name: 'Taille',
      colorsEnabled: false,
      values: [{ id: 's', label: 'S', color: null }],
    }
    render(
      <ChakraProvider value={defaultSystem}>
        <h3 id="composer-heading">Faites votre sélection</h3>
        <VariantGridComposer
          grid={buildVariantGrid(
            [
              axis,
              {
                ...axis,
                id: 'color',
                name: 'Couleur',
                values: [{ id: 'red', label: 'Rouge', color: null }],
              },
            ],
            [combo(['s', 'red'])]
          )}
          lines={[]}
          onChange={() => {}}
          hasDates={false}
          labelledBy="composer-heading"
        />
      </ChakraProvider>
    )
    expect(
      screen.getByRole('table', { name: 'Faites votre sélection' })
    ).toBeInTheDocument()
  })
})
