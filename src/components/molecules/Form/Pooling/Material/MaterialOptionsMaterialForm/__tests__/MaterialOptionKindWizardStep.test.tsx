import { act, screen } from '@testing-library/react'
import React, { createRef } from 'react'
import { LuLayers } from 'react-icons/lu'
import { vi } from 'vitest'

import { render } from '@/test-utils'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (k: string) => k,
  }),
}))

import { MaterialOptionKindWizardStep } from '../dialog/MaterialOptionKindWizardStep'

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

describe('MaterialOptionKindWizardStep', () => {
  it('renders create step heading and kind cards', async () => {
    await act(async () => {
      render(
        <MaterialOptionKindWizardStep
          onWizardPickKeyDown={() => {}}
          pickedKindForCreate="basic"
          onPickedKindChange={() => {}}
          kindPickerFirstRadioRef={createRef<HTMLInputElement>()}
          onGoNext={() => {}}
          wizardDetailKind="basic"
          WizardDetailIco={LuLayers}
          wizardDetailPoints={['point.a', 'point.b']}
        />
      )
    })

    expect(
      screen.getByText('pooling.form.addons.wizard.createStepTitle')
    ).toBeInTheDocument()
    expect(
      screen.getAllByText('pooling.form.addons.wizard.basicCardTitle').length
    ).toBeGreaterThan(0)
    expect(
      screen.getByText('pooling.form.addons.wizard.consumableCardTitle')
    ).toBeInTheDocument()
    expect(screen.getByText('point.a')).toBeInTheDocument()
    expect(screen.getByText('point.b')).toBeInTheDocument()
  })
})
