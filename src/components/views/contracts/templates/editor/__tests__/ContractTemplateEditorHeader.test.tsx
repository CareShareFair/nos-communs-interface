import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { render, screen } from '@testing-library/react'
import React from 'react'
import { describe, expect, it, vi } from 'vitest'

import { ContractTemplateEditorHeader } from '../ContractTemplateEditorHeader'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@/routing', () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a href={to}>{children}</a>
  ),
}))

const renderHeader = (state: {
  isPublished: boolean
  dirty: boolean
  hasUnpublishedChanges: boolean
  missingRequiredCount?: number
}) =>
  render(
    <ChakraProvider value={defaultSystem}>
      <ContractTemplateEditorHeader
        scope="network"
        backTo={{ label: 'Documents', to: '/n/vega/settings/documents' }}
        name="Convention"
        onNameChange={vi.fn()}
        revision={1}
        saving={false}
        publishing={false}
        previewPending={false}
        onSave={vi.fn()}
        onPublish={vi.fn()}
        onPreviewPdf={vi.fn()}
        missingRequiredCount={0}
        {...state}
      />
    </ChakraProvider>
  )

const publishButton = () =>
  screen.getByRole('button', { name: /contracts.templates.editor.publish/ })

describe('ContractTemplateEditorHeader', () => {
  it('does not offer to republish a template nothing changed in', () => {
    renderHeader({
      isPublished: true,
      dirty: false,
      hasUnpublishedChanges: false,
    })
    expect(publishButton()).toBeDisabled()
  })

  it('offers to publish saved changes', () => {
    renderHeader({
      isPublished: true,
      dirty: false,
      hasUnpublishedChanges: true,
    })
    expect(publishButton()).toBeEnabled()
  })

  it('offers to publish unsaved edits, which publishing saves first', () => {
    renderHeader({
      isPublished: true,
      dirty: true,
      hasUnpublishedChanges: false,
    })
    expect(publishButton()).toBeEnabled()
  })

  it('offers to publish a draft that was never published', () => {
    renderHeader({
      isPublished: false,
      dirty: false,
      hasUnpublishedChanges: false,
    })
    expect(publishButton()).toBeEnabled()
  })

  it('holds publishing while required variables are missing', () => {
    renderHeader({
      isPublished: false,
      dirty: true,
      hasUnpublishedChanges: true,
      missingRequiredCount: 2,
    })
    expect(publishButton()).toBeDisabled()
  })
})
