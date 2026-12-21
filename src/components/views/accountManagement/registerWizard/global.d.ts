import 'little-state-machine'

import {
  RegisterWizardCredentialsFormData,
  RegisterWizardLocationFormData,
  RegisterWizardPersonalInformationsFormData,
  RegisterWizardPreferencesFormData,
} from '@/components/views/accountManagement/registerWizard/RegisterWizardHomeView.types'

declare module 'little-state-machine' {
  interface GlobalState {
    invitationId?: string
    invitedLanguage?: string
    invitedNetworkSlug?: string
    invitedNetworkName?: string
    invitedNetworkLogoUrl?: string
    invitedCircleSlug?: string
    invitedCircleName?: string
    invitedCircleLogoUrl?: string
    credentials: RegisterWizardCredentialsFormData
    personalInformations: RegisterWizardPersonalInformationsFormData
    location: RegisterWizardLocationFormData
    preferences: RegisterWizardPreferencesFormData
    selectedProfile?: 'member' | 'animator' | 'federator'
    errors?: Record<string, string>
  }
}
