import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ContractDocumentPreview } from '../ContractDocumentPreview'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) =>
      options?.percent !== undefined
        ? `${key} ${String(options.percent)}`
        : key,
  }),
}))

vi.mock('../SampleBookingSelect', () => ({ SampleBookingSelect: () => null }))

global.ResizeObserver ??= class {
  observe() {}
  disconnect() {}
  unobserve() {}
} as unknown as typeof ResizeObserver

describe('ContractDocumentPreview full screen', () => {
  it('expands the preview into a full-page view that zooms', async () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <ContractDocumentPreview
          html="<p>x</p>"
          loading={false}
          stale={false}
          sampleKey="k"
          onSampleChange={vi.fn()}
        />
      </ChakraProvider>
    )

    await userEvent.click(
      screen.getByRole('button', {
        name: 'contracts.templates.editor.preview.expand',
      })
    )

    const dialog = await screen.findByRole('dialog')
    expect(dialog).toBeInTheDocument()
    const zoomIn = screen.getByRole('button', {
      name: 'contracts.templates.editor.preview.zoomIn',
    })
    const before = screen.getByTestId('preview-zoom-level').textContent
    await userEvent.click(zoomIn)
    expect(screen.getByTestId('preview-zoom-level').textContent).not.toBe(
      before
    )
  })
})
