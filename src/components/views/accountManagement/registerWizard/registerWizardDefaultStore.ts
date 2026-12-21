import {
  CommunicationMode,
  ThemeMode,
  WeekStartDay,
} from '@/graphql/api/generated'

export const registerWizardDefaultStore = {
  invitationId: undefined as string | undefined,
  invitedLanguage: undefined as string | undefined,
  invitedNetworkSlug: undefined as string | undefined,
  invitedNetworkName: undefined as string | undefined,
  invitedNetworkLogoUrl: undefined as string | undefined,
  invitedCircleSlug: undefined as string | undefined,
  invitedCircleName: undefined as string | undefined,
  invitedCircleLogoUrl: undefined as string | undefined,
  credentials: {
    email: '',
    password: '',
    acceptTerms: false,
  },
  personalInformations: {
    avatar: undefined,
    firstname: '',
    lastname: '',
    countryCode: 33,
    nationalNumber: '',
    birthDate: undefined,
    bio: '',
  },
  location: {
    address: '',
    postalCode: '',
    city: '',
    country: '',
    latitude: '',
    longitude: '',
  },
  preferences: {
    themeMode: ThemeMode.System,
    abbreviatedName: true,
    preferedCommunicationMode: CommunicationMode.Email,
    weekStartDay: WeekStartDay.Monday,
  },
  templates: {
    selectedTemplateIds: [],
  },
  selectedProfile: undefined as 'member' | 'animator' | 'federator' | undefined,
  errors: undefined as Record<string, string> | undefined,
}
