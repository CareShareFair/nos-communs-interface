import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import type { GeocodedPlace } from '@/hooks/useGeocode'
import { render } from '@/test-utils'

import {
  AddressSearch,
  placeToAddressEvent,
  typedHouseNumber,
  withTypedHouseNumber,
} from '../AddressSearch'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'fr' } }),
}))

const PLACE: GeocodedPlace = {
  id: 'N1',
  label: '12 Rue de l’Exemple, 12345 Exempleville, France',
  lat: 45.76,
  lng: 4.83,
  parts: {
    street: '12 Rue de l’Exemple',
    postcode: '12345',
    city: 'Exempleville',
    country: 'France',
    countryCode: 'FR',
  },
}

// The geocoder answers with one place, whatever is typed.
vi.mock('@/hooks/useGeocode', () => ({
  useGeocode: (query: string) => ({
    places: query.trim().length >= 3 ? [PLACE] : [],
    loading: false,
    failed: false,
  }),
}))

// No map engine in tests: the map says it cannot be drawn.
vi.mock('@/hooks/useMap', () => ({
  useMap: () => ({
    containerRef: { current: null },
    map: null,
    available: false,
    motion: () => 0,
  }),
}))

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
})

describe('AddressSearch (Nos Communs, without Google Maps)', () => {
  it('keeps the street, the town and the postcode apart', () => {
    expect(placeToAddressEvent(PLACE)).toEqual({
      coordinates: { lat: 45.76, lng: 4.83 },
      address: '12 Rue de l’Exemple',
      city: 'Exempleville',
      postalCode: '12345',
      country: 'France',
      countryCode: 'FR',
      label: PLACE.label,
    })
  })

  it('uses the whole label when the place has no street', () => {
    expect(placeToAddressEvent({ ...PLACE, parts: undefined }).address).toBe(
      PLACE.label
    )
  })

  it('tells the form the address picked among the places found', async () => {
    const onAddressChanged = vi.fn()
    render(
      <AddressSearch
        onAddressChanged={onAddressChanged}
        defaultValue={{ address: '100 avenue de la mairie, exempleville' }}
      />
    )

    const field = screen.getByRole('textbox')
    await userEvent.clear(field)
    await userEvent.type(field, '12 rue de l')
    await userEvent.click(screen.getByRole('button', { name: PLACE.label }))

    expect(onAddressChanged).toHaveBeenCalledWith(placeToAddressEvent(PLACE))
    expect(field).toHaveValue(PLACE.label)
    // Picked: the list closes.
    expect(
      screen.queryByRole('button', { name: PLACE.label })
    ).not.toBeInTheDocument()
  })

  it('Enter picks the first place found and never sends the form', async () => {
    const onAddressChanged = vi.fn()
    const onSubmit = vi.fn((event: { preventDefault: () => void }) =>
      event.preventDefault()
    )
    render(
      <form onSubmit={onSubmit}>
        <AddressSearch onAddressChanged={onAddressChanged} mode="light" />
      </form>
    )

    const field = screen.getByRole('textbox')
    await userEvent.type(field, '12 rue de l{Enter}')

    expect(onSubmit).not.toHaveBeenCalled()
    expect(onAddressChanged).toHaveBeenCalledWith(placeToAddressEvent(PLACE))
  })

  it('keeps the house number typed when the place found has none', () => {
    const street: GeocodedPlace = {
      ...PLACE,
      label: 'Traverse de l’Exemple, 12345 Exempleville, France',
      parts: { ...PLACE.parts!, street: 'Traverse de l’Exemple' },
    }
    expect(typedHouseNumber('27 traverse de l')).toBe('27')
    expect(typedHouseNumber('12 bis rue X')).toBe('12 bis')
    expect(typedHouseNumber('Traverse')).toBe('')

    const kept = withTypedHouseNumber(street, '27 traverse de l')
    expect(kept.label).toBe(
      '27 Traverse de l’Exemple, 12345 Exempleville, France'
    )
    expect(placeToAddressEvent(kept).address).toBe('27 Traverse de l’Exemple')
    // A place that has its own number keeps it.
    expect(withTypedHouseNumber(PLACE, '27 rue')).toBe(PLACE)
    // The number is never put on another street, and a postcode is not a number.
    expect(withTypedHouseNumber(street, '27 rue de la Gare')).toBe(street)
    expect(typedHouseNumber('12345 traverse')).toBe('')
    const gare: GeocodedPlace = {
      ...PLACE,
      label: 'Rue de la Gare, 12345 Exempleville, France',
      parts: { ...PLACE.parts!, street: 'Rue de la Gare' },
    }
    expect(withTypedHouseNumber(gare, '27 rue de la garenne')).toBe(gare)
    // A named place is not at the number typed.
    const hall: GeocodedPlace = {
      ...street,
      label: 'Maison des associations, Traverse de l’Exemple, Exempleville',
    }
    expect(withTypedHouseNumber(hall, '27 traverse de l')).toBe(hall)
    expect(
      withTypedHouseNumber(street, '27 Traverse de l’Exemple, Exempleville')
        .label
    ).toBe('27 Traverse de l’Exemple, 12345 Exempleville, France')
  })
})
