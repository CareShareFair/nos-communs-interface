import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { TemplateSourceExternalPanel } from '../TemplateSourceExternalPanel'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'fr' },
  }),
}))

const KEY = 'communities.settings.bookingDocuments.template.external'

const renderPanel = (reportMode: boolean) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <TemplateSourceExternalPanel reportMode={reportMode} />
    </ChakraProvider>
  )

describe('TemplateSourceExternalPanel', () => {
  it('walks through the upload, the signatory and the zones for a signed contract', () => {
    renderPanel(false)
    expect(screen.getByText(`${KEY}.title`)).toBeInTheDocument()
    expect(screen.getByText(`${KEY}.steps.upload`)).toBeInTheDocument()
    expect(screen.getByText(`${KEY}.steps.signatory`)).toBeInTheDocument()
    expect(screen.getByText(`${KEY}.steps.zones`)).toBeInTheDocument()
    expect(screen.getByText(`${KEY}.steps.send`)).toBeInTheDocument()
    expect(screen.queryByText(`${KEY}.report`)).not.toBeInTheDocument()
  })

  it('only shares the file when nobody signs for the community', () => {
    renderPanel(true)
    expect(screen.getByText(`${KEY}.steps.upload`)).toBeInTheDocument()
    expect(screen.getByText(`${KEY}.report`)).toBeInTheDocument()
    expect(screen.queryByText(`${KEY}.steps.signatory`)).not.toBeInTheDocument()
    expect(screen.queryByText(`${KEY}.steps.zones`)).not.toBeInTheDocument()
  })
})
