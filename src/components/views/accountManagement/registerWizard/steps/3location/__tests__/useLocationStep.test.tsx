import { ChakraProvider, defaultSystem } from '@chakra-ui/react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { registerWizardDefaultStore } from '@/components/views/accountManagement/registerWizard/registerWizardDefaultStore'

const mocks = vi.hoisted(() => ({
  updateLocation: vi.fn(),
  next: vi.fn(),
  typing: false,
  pick: undefined as undefined | (() => void),
  clear: undefined as undefined | (() => void),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))
vi.mock('little-state-machine', () => ({
  useStateMachine: () => ({
    state: { ...registerWizardDefaultStore },
    actions: { updateLocation: mocks.updateLocation, updateErrors: vi.fn() },
  }),
}))
vi.mock('@/components/wizard/StepWizardContext', () => ({
  useStepWizard: () => ({
    prev: vi.fn(),
    next: mocks.next,
    currentStep: 3,
    minStep: 0,
  }),
}))
vi.mock('@/components/molecules/Pager/PrevNextNav', () => ({
  PrevNextNav: () => <button type="submit">next</button>,
}))
// The search itself is tested on its own: here it either picks a place or says it is typing.
vi.mock('@/components/atoms/Form/AddressSearch/AddressSearch', () => ({
  AddressSearch: ({
    onAddressChanged,
    onTypingChange,
  }: {
    onAddressChanged: (e: unknown) => void
    onTypingChange: (t: boolean, empty: boolean) => void
  }) => {
    const place = {
      address: '27 Traverse de l’Exemple',
      label: '27 Traverse de l’Exemple, 12345 Exempleville, France',
      city: 'Exempleville',
      postalCode: '12345',
      country: 'France',
      countryCode: 'FR',
      coordinates: { lat: 45.76, lng: 4.83 },
    }
    mocks.pick = () => {
      onTypingChange(false, false)
      onAddressChanged(place)
    }
    mocks.clear = () => onTypingChange(false, true)
    React.useEffect(() => {
      onTypingChange(mocks.typing, false)
      if (!mocks.typing) {
        onAddressChanged(place)
      }
    }, [])

    return null
  },
}))

import { useLocationStep } from '../useLocationStep'

const Step = () => {
  const { left } = useLocationStep()

  return <ChakraProvider value={defaultSystem}>{left}</ChakraProvider>
}

describe('useLocationStep (Nos Communs)', () => {
  beforeEach(() => {
    mocks.updateLocation.mockReset()
    mocks.next.mockReset()
  })

  it('keeps the street, the town, the postcode and the position of the place picked', async () => {
    mocks.typing = false
    render(<Step />)
    fireEvent.click(screen.getByRole('button', { name: 'next' }))

    await waitFor(() => expect(mocks.next).toHaveBeenCalled())
    expect(mocks.updateLocation).toHaveBeenCalledWith(
      expect.objectContaining({
        address: '27 Traverse de l’Exemple',
        city: 'Exempleville',
        postalCode: '12345',
        country: 'France',
        latitude: '45.76',
        longitude: '4.83',
      })
    )
  })

  it('asks to pick the address when one was typed and never picked', async () => {
    mocks.typing = true
    render(<Step />)
    fireEvent.click(screen.getByRole('button', { name: 'next' }))

    expect(
      await screen.findByText('register.wizard.location.fields.address.pick')
    ).toBeTruthy()
    expect(mocks.next).not.toHaveBeenCalled()
  })

  it('goes on once the address is picked after the message', async () => {
    mocks.typing = true
    render(<Step />)
    fireEvent.click(screen.getByRole('button', { name: 'next' }))
    await screen.findByText('register.wizard.location.fields.address.pick')

    act(() => mocks.pick?.())
    fireEvent.click(screen.getByRole('button', { name: 'next' }))

    await waitFor(() => expect(mocks.next).toHaveBeenCalled())
    expect(mocks.updateLocation).toHaveBeenCalledWith(
      expect.objectContaining({ city: 'Exempleville', postalCode: '12345' })
    )
  })

  it('sends no address once the field is emptied', async () => {
    mocks.typing = false
    render(<Step />)
    act(() => mocks.clear?.())
    fireEvent.click(screen.getByRole('button', { name: 'next' }))

    await waitFor(() => expect(mocks.next).toHaveBeenCalled())
    expect(mocks.updateLocation).toHaveBeenCalledWith(
      expect.objectContaining({
        address: '',
        city: '',
        postalCode: '',
        latitude: '',
        longitude: '',
      })
    )
  })
})
