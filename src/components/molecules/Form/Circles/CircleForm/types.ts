import { Base64File } from '@utils/image'

import { CircleForm__CircleFragment } from '@/graphql/api/generated'

export type CircleFormData = CircleInformationFormData &
  CircleMediaFormData &
  CircleLocationFormData

export type CircleInformationFormData = {
  name: string
  description?: string
  website?: string
  indexable: boolean
}
export type CircleMediaFormData = {
  logo?: Base64File | null
  removeLogo?: boolean
  cover?: Base64File | null
  removeCover?: boolean
  insuranceCertificateDocument?: Base64File | null
  insuranceExpiresAt?: string
  removeInsuranceCertificate?: boolean
}
export type CircleLocationFormData = {
  explicitLocationLabel: string
  address: string
  latitude: string
  longitude: string
}
export type CircleDeleteFormData = {
  id: string
}
export type InsuranceCertificateFormData = {
  insuranceCertificateDocument?: Base64File | null
  insuranceExpiresAt?: string
  removeInsuranceCertificate?: boolean
}

export enum CircleFormSteps {
  Information = 'information',
  Location = 'location',
  Media = 'media',
}

export type Props = {
  step?: CircleFormSteps
  onSubmit: (values: CircleFormData) => Promise<void>
  onDelete?: (circle: CircleForm__CircleFragment) => void
  path?: string
}
