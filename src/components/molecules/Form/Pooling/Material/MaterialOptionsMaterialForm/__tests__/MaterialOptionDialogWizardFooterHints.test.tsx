import { screen } from '@testing-library/react'
import React from 'react'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string) => k,
  }),
}))

import { MaterialOptionDialogWizardFooterHints } from '../dialog/MaterialOptionDialogWizardFooterHints'

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation(() => ({
      matches: false,
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  })
})

describe('MaterialOptionDialogWizardFooterHints', () => {
  it('renders keyboard shortcut hints', () => {
    render(<MaterialOptionDialogWizardFooterHints borderTopColor="gray.200" />)
    expect(
      screen.getByText('pooling.form.addons.wizard.keyboardHintEsc')
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.form.addons.wizard.keyboardHintArrows')
    ).toBeInTheDocument()
    expect(
      screen.getByText('pooling.form.addons.wizard.keyboardHintEnter')
    ).toBeInTheDocument()
  })
})
