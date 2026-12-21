import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { MaterialCharacteristics } from '../MaterialCharacteristics'
import type { VariantAxisView } from '../variants/materialVariantsUtils'

const axes: VariantAxisView[] = [
  {
    id: 'a-color',
    name: 'Couleur',
    colorsEnabled: true,
    values: [{ id: 'red', label: 'Rouge', color: '#ff0000' }],
  },
]

const renderTable = (
  props: Partial<Parameters<typeof MaterialCharacteristics>[0]>
) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <MaterialCharacteristics customFields={null} {...props} />
    </ChakraProvider>
  )

describe('MaterialCharacteristics', () => {
  it('shows a row per variant axis even without custom fields', () => {
    renderTable({ axes })
    expect(screen.getByText('Couleur')).toBeTruthy()
    const list = screen.getByRole('list', { name: 'Couleur' })
    expect(within(list).getByText('Rouge')).toBeTruthy()
  })

  it('renders nothing without axes, reference or fields', () => {
    const { container } = renderTable({})
    expect(container.querySelector('table')).toBeNull()
  })
})
