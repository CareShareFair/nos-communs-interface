import { Base64File } from '@utils/image'

import {
  CommunicationMode,
  ThemeMode,
  WeekStartDay,
} from '@/graphql/api/generated'

export type RegisterWizardCredentialsFormData = {
  email: string
  password: string
  /**
   * The terms-of-use checkbox. Sent as is with `createUser`, where the API stamps the
   * acceptance on the new account.
   */
  acceptTerms?: boolean
}

export type RegisterWizardPersonalInformationsFormData = {
  avatar?: Base64File
  birthDate?: string
  bio?: string
  countryCode: number
  gender?: 'male' | 'female' | 'nonBinary' | ''
  firstname: string
  lastname: string
  nationalNumber: string
}

export type RegisterWizardLocationFormData = {
  address: string
  postalCode: string
  city: string
  country: string
  latitude: string
  longitude: string
}

export type RegisterWizardPreferencesFormData = {
  themeMode: ThemeMode
  abbreviatedName: boolean
  preferedCommunicationMode: CommunicationMode | null
  weekStartDay: WeekStartDay
}
