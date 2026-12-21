import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import {
  ContractDocumentPreview,
  previewScrollTop,
} from '../ContractDocumentPreview'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('../SampleBookingSelect', () => ({ SampleBookingSelect: () => null }))

describe('ContractDocumentPreview', () => {
  it('lets the parent measure the sheet but never runs the document scripts', () => {
    global.ResizeObserver ??= class {
      observe() {}
      disconnect() {}
      unobserve() {}
    } as unknown as typeof ResizeObserver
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
    const frame = screen.getByTitle('contracts.templates.editor.preview.title')
    expect(frame.getAttribute('sandbox')).toBe('allow-same-origin')
    // A small margin around the text on screen; the printed PDF keeps its own @page margins.
    expect(frame.getAttribute('srcdoc')).toContain('@media screen')
  })

  it('scrolls the highlighted article a little below the top of the panel', () => {
    expect(previewScrollTop(1600, 0.5)).toBe(760)
    expect(previewScrollTop(30, 0.5)).toBe(0)
  })
})
