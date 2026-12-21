export type AddressChangedEvent = {
  coordinates?: {
    lat: number
    lng: number
  }
  address?: string
  /** Nos Communs: the whole address on one line ("12 Rue X, 69001 Lyon, France"). */
  label?: string
} & Partial<AddressInfo>

export type AddressSearchMode = 'map' | 'light'

export interface AddressSearchProps {
  placeholder?: string
  onAddressChanged: (event: AddressChangedEvent) => void
  defaultValue?: {
    address?: string | null
    latitude?: string | null
    longitude?: string | null
  }
  mode?: AddressSearchMode
  width?: string
  /**
   * Nos Communs: told whether something typed is still waiting for a pick in the list, so
   * that a form can refuse to go on with an address that was never chosen; `empty` says the
   * field was emptied (the address chosen before is then taken back).
   */
  onTypingChange?: (typing: boolean, empty: boolean) => void
}

export interface AddressInfo {
  city: string
  postalCode: string
  country: string
  countryCode: string
}

export interface SearchInputProps {
  value: string
  onChange: (value: string) => void
  /** Nos Communs: Enter never sends the form around the field; it calls this instead. */
  onEnter?: () => void
  id?: string
  ariaLabel?: string
  ariaControls?: string
  placeholder: string
  width?: string
}
