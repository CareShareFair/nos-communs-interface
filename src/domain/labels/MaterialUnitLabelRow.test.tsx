import { render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import { Provider } from '@/components/ui/provider'

import type { LabelSpec } from './labelTypes'
import { MaterialUnitLabelRow } from './MaterialUnitLabelRow'

vi.mock('./LabelPreview', () => ({ LabelPreview: () => null }))
vi.mock('./LabelDownloadSplitButton', () => ({
  LabelDownloadSplitButton: () => null,
}))

beforeAll(() => {
  // The Chakra provider's color mode reads it; jsdom lacks it.
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

const spec: LabelSpec = {
  title: 'Unité 3',
  subtitle: 'Rouge · M · T-shirt',
  monoRef: 'TS-3',
  url: 'https://example.test/u/3',
  caption: 'Scannez',
  fileName: 'unit-3',
}

const renderRow = (rowSpec: LabelSpec) =>
  render(
    <Provider>
      <MaterialUnitLabelRow spec={rowSpec} busy={false} onDownload={vi.fn()} />
    </Provider>
  )

describe('MaterialUnitLabelRow', () => {
  it('shows the subtitle, variant first, under the unit title', () => {
    renderRow(spec)
    expect(screen.getByText('Unité 3')).toBeInTheDocument()
    expect(screen.getByText('Rouge · M · T-shirt')).toBeInTheDocument()
    expect(screen.getByText('TS-3')).toBeInTheDocument()
  })

  it('renders no subtitle line without one', () => {
    const { container } = renderRow({ ...spec, subtitle: undefined })
    expect(container.querySelectorAll('p')).toHaveLength(2)
  })
})
