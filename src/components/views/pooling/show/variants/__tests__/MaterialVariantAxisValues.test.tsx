import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MaterialVariantAxisValues } from '../MaterialVariantAxisValues'
import type { VariantAxisView } from '../materialVariantsUtils'

const axes: VariantAxisView[] = [
  {
    id: 'a-color',
    name: 'Couleur',
    colorsEnabled: true,
    values: [
      { id: 'red', label: 'Rouge', color: '#ff0000' },
      { id: 'blue', label: 'Bleu', color: '#0000ff' },
    ],
  },
  {
    id: 'a-size',
    name: 'Taille',
    colorsEnabled: false,
    values: [
      { id: 's', label: 'S', color: '#123456' },
      { id: 'm', label: 'M' },
    ],
  },
]

const renderSummary = (value: VariantAxisView[]) =>
  render(
    <ChakraProvider value={defaultSystem}>
      {value.map((axis) => (
        <div key={axis.id}>
          <span id={`label-${axis.id}`}>{axis.name}</span>
          <MaterialVariantAxisValues
            axis={axis}
            labelledBy={`label-${axis.id}`}
          />
        </div>
      ))}
    </ChakraProvider>
  )

describe('MaterialVariantAxisValues', () => {
  it('lists each axis with all its values', () => {
    renderSummary(axes)
    const colors = screen.getByRole('list', { name: 'Couleur' })
    expect(within(colors).getAllByRole('listitem')).toHaveLength(2)
    expect(within(colors).getByText('Rouge')).toBeTruthy()
    const sizes = screen.getByRole('list', { name: 'Taille' })
    expect(within(sizes).getByText('S')).toBeTruthy()
    expect(within(sizes).getByText('M')).toBeTruthy()
  })

  it('shows colour dots only on axes with colours enabled', () => {
    renderSummary(axes)
    const dots = (name: string) =>
      Array.from(
        screen
          .getByRole('list', { name })
          .querySelectorAll<HTMLElement>('span[aria-hidden]')
      ).map((dot) => dot.style.backgroundColor)
    expect(dots('Couleur')).toEqual(['rgb(255, 0, 0)', 'rgb(0, 0, 255)'])
    expect(dots('Taille')).toEqual([])
  })
})
