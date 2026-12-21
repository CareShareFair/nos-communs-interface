import {
  Box,
  Container,
  Flex,
  Grid,
  GridItem,
  Heading,
  Link,
  Stack,
  VStack,
} from '@chakra-ui/react'
import { IconType } from 'react-icons'
import {
  LuComponent,
  LuLayoutGrid,
  LuRocket,
  LuShoppingCart,
} from 'react-icons/lu'
import { Link as RouterLink } from '@/routing'

import { AIIcon } from '@/components/library/application/ai/AIIcon'
import { BannerIcon } from '@/components/library/application/assets/BannerIcon'
import { BlogIcon } from '@/components/library/application/assets/BlogIcon'
import { CareersIcon } from '@/components/library/application/assets/CareersIcon'
import { ContactIcon } from '@/components/library/application/assets/ContactIcon'
import { CtaIcon } from '@/components/library/application/assets/CtaIcon'
import { DividersIcon } from '@/components/library/application/assets/DividersIcon'
import { HeaderIcon } from '@/components/library/application/headers/HeaderIcon'
import { ProfilesIcon } from '@/components/library/application/profiles/ProfilesIcon'
import { StaticPagesRoutes } from '@/routes/_hooks/routes.enum'

import { useColorModeValue } from '../ui/color-mode'
import { CardsIcon } from './application/assets/CardsIcon'
import { ElementsIcon } from './application/assets/ElementsIcon'
import { FaqIcon } from './application/assets/FaqIcon'
import { FeaturesIcon } from './application/assets/FeaturesIcon'
import { FeedsIcon } from './application/assets/Feeds'
import { FootersIcon } from './application/assets/FootersIcon'
import { HelpCenterIcon } from './application/assets/HelpCenterIcon'
import { HeroesIcon } from './application/assets/HeroesIcon'
import { LayoutsIcon } from './application/assets/LayoutsIcon'
import { LogosIcon } from './application/assets/LogosIcon'
import { NavbarsIcon } from './application/assets/NavbarsIcon'
import { OnboardingIcon } from './application/assets/OnboardingIcon'
import { PricingIcon } from './application/assets/PricingIcon'
import { ProductCategoriesIcon } from './application/assets/ProductCategoriesIcon'
import { ProductGridIcon } from './application/assets/ProductGridIcon'
import { ProductReviewsIcon } from './application/assets/ProductReviewsIcon'
import { ShoppingCartsIcon } from './application/assets/ShoppingCartsIcon'
import { StatsIcon } from './application/assets/StatsIcon'
import { StoreSignupOffersIcon } from './application/assets/StoreSignupOffers'
import { TeamsIcon } from './application/assets/TeamsIcon'
import { TestimonialsIcon } from './application/assets/TestimonialsIcon'
import { AuthIcon } from './application/auth/AuthIcon'
import { ChartsIcon } from './application/charts/ChartsIcon'
import { PropertyPanelsIcon } from './application/property-panels/PropertyPanelsIcon'
import { SettingsIcon } from './application/settings/SettingsIcon'
import { SharingIcon } from './application/sharing/SharingIcon'
import { SidebarsIcon } from './application/sidebars/SidebarsIcons'

// AI Components
export { Block as AiPromptWithAction01 } from './application/ai/ai-prompt-with-action-01/block'
export { Block as AiPromptWithAction02 } from './application/ai/ai-prompt-with-action-02/block'
export { Block as AiPromptWithActionCentered } from './application/ai/ai-prompt-with-action-centered/block'
export { Block as AiStudioPlayground } from './application/ai/ai-studio-playground/block'

// Feature Components
export { Block as Feature01 } from './application/feature/feature-01/block'
export { Block as Feature02 } from './application/feature/feature-02/block'
export { Block as Feature03 } from './application/feature/feature-03/block'
export { Block as Feature04 } from './application/feature/feature-04/block'
export { Block as Feature05 } from './application/feature/feature-05/block'
export { Block as Feature06 } from './application/feature/feature-06/block'
export { Block as Feature07 } from './application/feature/feature-07/block'
export { Block as Feature08 } from './application/feature/feature-08/block'
export { Block as Feature10 } from './application/feature/feature-10/block'
export { Block as FeatureBentoGrid01 } from './application/feature/feature-bento-grid-01/block'
export { Block as FeatureBentoGrid02 } from './application/feature/feature-bento-grid-02/block'

// Help Center Components
export { Block as HelpCenterSection01 } from './marketing/help-center/help-center-section-01/block'

// Feed Components
export { Block as FeedWithComments01 } from './application/feeds/feed-with-comments-01/block'
export { Block as FeedWithUpvote01 } from './application/feeds/feed-with-upvote-01/block'

// Login Components
export { Block as LoginWithEmailAndPassword01 } from './application/auth/login-with-email-and-password-01/block'
export { Block as LoginWithEmailAndPassword02 } from './application/auth/login-with-email-and-password-02/block'
export { Block as LoginWithEmailAndPassword03 } from './application/auth/login-with-email-and-password-03/block'
export { Block as LoginWithOtp01 } from './application/auth/login-with-otp-01/block'

// Onboarding Components
export { Block as OnboardingSimple01 } from './application/onboarding/onboarding-simple-01/block'
export { Block as OnboardingSimple02 } from './application/onboarding/onboarding-simple-02/block'
export { Block as OnboardingSimple03 } from './application/onboarding/onboarding-simple-03/block'
export { Block as OnboardingWithChecklist } from './application/onboarding/onboarding-with-checklist/block'
export { Block as OnboardingWithImage01 } from './application/onboarding/onboarding-with-image-01/block'
export { Block as OnboardingWithImage02 } from './application/onboarding/onboarding-with-image-02/block'
export { Block as OnboardingWithImage03 } from './application/onboarding/onboarding-with-image-03/block'
export { Block as OnboardingWithImage04 } from './application/onboarding/onboarding-with-image-04/block'
export { Block as OnboardingWithVideo } from './application/onboarding/onboarding-with-video/block'
export { Block as OnboardingWorkspace01 } from './application/onboarding/onboarding-workspace-01/block'
export { Block as OnboardingWorkspace02 } from './application/onboarding/onboarding-workspace-02/block'
export { Block as OnboardingWorkspace03 } from './application/onboarding/onboarding-workspace-03/block'
export { Block as OnboardingWorkspace04 } from './application/onboarding/onboarding-workspace-04/block'
export { Block as OnboardingWorkspace05 } from './application/onboarding/onboarding-workspace-05/block'

// Page Header Components
export { Block as PageHeader } from './application/headers/page-header/block'
export { Block as PageHeaderCentered } from './application/headers/page-header-centered/block'
export { Block as PageHeaderWithActions01 } from './application/headers/page-header-with-actions-01/block'
export { Block as PageHeaderWithActions02 } from './application/headers/page-header-with-actions-02/block'
export { Block as PageHeaderWithCallToAction } from './application/headers/page-header-with-call-to-action/block'
export { Block as PageHeaderWithForm } from './application/headers/page-header-with-form/block'

// Profile Components
export { Block as Profile01 } from './application/profiles/profile-01/block'
export { Block as Profile02 } from './application/profiles/profile-02/block'
export { Block as Profile03 } from './application/profiles/profile-03/block'
export { Block as Profile04 } from './application/profiles/profile-04/block'
export { Block as Profile05 } from './application/profiles/profile-05/block'
export { Block as Profile06 } from './application/profiles/profile-06/block'
export { Block as Profile07 } from './application/profiles/profile-07/block'
export { Block as Profile08 } from './application/profiles/profile-08/block'

// Property Panel Components
export { Block as PropertyPanel00 } from './application/property-panels/property-panel-00/block'
export { Block as PropertyPanel01 } from './application/property-panels/property-panel-01/block'
export { Block as PropertyPanel02 } from './application/property-panels/property-panel-02/block'
export { Block as PropertyPanel03 } from './application/property-panels/property-panel-03/block'

// Section Header Components
export { Block as SectionHeader } from './application/headers/section-header/block'
export { Block as SectionHeaderWithCallToAction } from './application/headers/section-header-with-call-to-action/block'

// Setting Components
export { Block as SettingAuthentication } from './application/settings/setting-authentication/block'
export { Block as SettingBilling } from './application/settings/setting-billing/block'
export { Block as SettingBillingSeats } from './application/settings/setting-billing-seats/block'
export { Block as SettingBillingUsage } from './application/settings/setting-billing-usage/block'
export { Block as SettingNotification } from './application/settings/setting-notification/block'
export { Block as SettingNotificationCheckbox } from './application/settings/setting-notification-checkbox/block'
export { Block as SettingNotificationSocial } from './application/settings/setting-notification-social/block'
export { Block as SettingProfile } from './application/settings/setting-profile/block'
export { Block as SettingProfileMinimal } from './application/settings/setting-profile-minimal/block'
export { Block as SettingProfileWithTheme } from './application/settings/setting-profile-with-theme/block'
export { Block as SettingTeam01 } from './application/settings/setting-team-01/block'
export { Block as SettingTeam02 } from './application/settings/setting-team-02/block'
export { Block as SettingTeam03 } from './application/settings/setting-team-03/block'

// Sharing Components
export { Block as Sharing00 } from './application/sharing/sharing-00/block'
export { Block as Sharing01 } from './application/sharing/sharing-01/block'
export { Block as Sharing02 } from './application/sharing/sharing-02/block'
export { Block as Sharing03 } from './application/sharing/sharing-03/block'
export { Block as Sharing04 } from './application/sharing/sharing-04/block'
export { Block as Sharing05 } from './application/sharing/sharing-05/block'

// Social Login Components
export { Block as SocialLoginWithEmail01 } from './application/auth/social-login-with-email-01/block'
export { Block as SocialLoginWithEmail02 } from './application/auth/social-login-with-email-02/block'
export { Block as SocialLoginWithEmail03 } from './application/auth/social-login-with-email-03/block'
export { Block as SocialLoginWithEmail04 } from './application/auth/social-login-with-email-04/block'

// Web3 Components
export { Block as Web3LoginWithEmail01 } from './application/auth/web3-login-with-email-01/block'

// Workspace Components
export { Block as WorkspaceLogin01 } from './application/auth/workspace-login-01/block'

// Divider Components
export { Block as DividerWithButton } from './application/divider/divider-with-button/block'
export { Block as DividerWithButtonGroup } from './application/divider/divider-with-button-group/block'
export { Block as DividerWithIconButton } from './application/divider/divider-with-icon-button/block'
export { Block as DividerWithText } from './application/divider/divider-with-text/block'

// Chart Components
export { Block as Charts00 } from './application/charts/charts-00/block'
export { Block as Charts01 } from './application/charts/charts-01/block'
export { Block as Charts02 } from './application/charts/charts-02/block'
export { Block as Charts03 } from './application/charts/charts-03/block'
export { Block as Charts04 } from './application/charts/charts-04/block'
// Navbars Components
export { Block as NavbarIsland } from './general/navbars/navbar-island/block'
export { Block as NavbarMultiLevel } from './general/navbars/navbar-multi-level/block'
export { Block as NavbarWithCallToAction } from './general/navbars/navbar-with-call-to-action/block'
export { Block as NavbarWithCenteredSearch } from './general/navbars/navbar-with-centered-search/block'
export { Block as NavbarWithSearch } from './general/navbars/navbar-with-search/block'

// Pages
export { AIPage } from './application/ai/AIPage'
export { AuthPage } from './application/auth/AuthPage'
export { ChartsPage } from './application/charts/ChartsPage'
export { DividersPage } from './application/divider/DividersPage'
export { FeaturePage } from './application/feature/FeaturePage'
export { FeedsPage } from './application/feeds/FeedsPage'
export { HeadersPage } from './application/headers/HeadersPage'
export { OnboardingPage } from './application/onboarding/OnboardingPage'
export { ProfilesPage } from './application/profiles/ProfilesPage'
export { PropertyPanelsPage } from './application/property-panels/PropertyPanelsPage'
export { SettingsPage } from './application/settings/SettingsPage'
export { SharingPage } from './application/sharing/SharingPage'
export { SidebarsPage } from './application/sidebars/SidebarsPage'
export { NavBarsPage } from './general/navbars/NavBarsPage'
export { HelpCenterPage } from './marketing/help-center/HelpCenterPage'

interface CategoryProps {
  title: string
  icon: IconType
  sections: {
    title: string
    icon: IconType
    to: string
    components: {
      name: string
      component: string
    }[]
  }[]
}

const categories: CategoryProps[] = [
  {
    title: 'Application',
    icon: LuLayoutGrid,
    sections: [
      {
        title: 'Intelligence Artificielle',
        icon: AIIcon,
        to: StaticPagesRoutes.LibraryAIPage,
        components: [
          {
            name: 'AI Prompt with Action 01',
            component: 'AiPromptWithAction01',
          },
          {
            name: 'AI Prompt with Action 02',
            component: 'AiPromptWithAction02',
          },
          {
            name: 'AI Prompt with Action Centered',
            component: 'AiPromptWithActionCentered',
          },
          {
            name: 'AI Studio Playground',
            component: 'AiStudioPlayground',
          },
        ],
      },
      {
        title: 'Authentification',
        icon: AuthIcon,
        to: StaticPagesRoutes.LibraryAuthPage,
        components: [
          {
            name: 'Login with Email and Password 01',
            component: 'LoginWithEmailAndPassword01',
          },
          {
            name: 'Login with Email and Password 02',
            component: 'LoginWithEmailAndPassword02',
          },
          {
            name: 'Login with Email and Password 03',
            component: 'LoginWithEmailAndPassword03',
          },
          { name: 'Login with OTP 01', component: 'LoginWithOtp01' },
          {
            name: 'Social Login with Email 01',
            component: 'SocialLoginWithEmail01',
          },
          {
            name: 'Social Login with Email 02',
            component: 'SocialLoginWithEmail02',
          },
          {
            name: 'Social Login with Email 03',
            component: 'SocialLoginWithEmail03',
          },
          {
            name: 'Social Login with Email 04',
            component: 'SocialLoginWithEmail04',
          },
          {
            name: 'Web3 Login with Email 01',
            component: 'Web3LoginWithEmail01',
          },
          {
            name: 'Workspace Login 01',
            component: 'WorkspaceLogin01',
          },
        ],
      },
      {
        title: 'Graphiques',
        icon: ChartsIcon,
        to: StaticPagesRoutes.LibraryChartsPage,
        components: [
          { name: 'Charts 00', component: 'Charts00' },
          { name: 'Charts 01', component: 'Charts01' },
          { name: 'Charts 02', component: 'Charts02' },
          { name: 'Charts 03', component: 'Charts03' },
          { name: 'Charts 04', component: 'Charts04' },
        ],
      },
      {
        title: 'Séparateurs',
        icon: DividersIcon,
        to: StaticPagesRoutes.LibraryDividersPage,
        components: [
          {
            name: 'Divider with Button',
            component: 'DividerWithButton',
          },
          {
            name: 'Divider with Button Group',
            component: 'DividerWithButtonGroup',
          },
          {
            name: 'Divider with Icon Button',
            component: 'DividerWithIconButton',
          },
          { name: 'Divider with Text', component: 'DividerWithText' },
        ],
      },
      {
        title: 'Flux',
        icon: FeedsIcon,
        to: StaticPagesRoutes.LibraryFeedsPage,
        components: [
          {
            name: 'Feed with Comments 01',
            component: 'FeedWithComments01',
          },
          {
            name: 'Feed with Upvote 01',
            component: 'FeedWithUpvote01',
          },
        ],
      },
      {
        title: 'Onboarding',
        icon: OnboardingIcon,
        to: StaticPagesRoutes.LibraryOnboardingPage,
        components: [],
      },
      {
        title: 'En-têtes',
        icon: HeaderIcon,
        to: StaticPagesRoutes.LibraryHeadersPage,
        components: [
          { name: 'Page Header', component: 'PageHeader' },
          {
            name: 'Page Header Centered',
            component: 'PageHeaderCentered',
          },
          {
            name: 'Page Header with Actions 01',
            component: 'PageHeaderWithActions01',
          },
          {
            name: 'Page Header with Actions 02',
            component: 'PageHeaderWithActions02',
          },
          {
            name: 'Page Header with Call to Action',
            component: 'PageHeaderWithCallToAction',
          },
          {
            name: 'Page Header with Form',
            component: 'PageHeaderWithForm',
          },
          { name: 'Section Header', component: 'SectionHeader' },
          {
            name: 'Section Header with Call to Action',
            component: 'SectionHeaderWithCallToAction',
          },
        ],
      },
      {
        title: 'Profils',
        icon: ProfilesIcon,
        to: StaticPagesRoutes.LibraryProfilesPage,
        components: [
          { name: 'Profile 01', component: 'Profile01' },
          { name: 'Profile 02', component: 'Profile02' },
          { name: 'Profile 03', component: 'Profile03' },
          { name: 'Profile 04', component: 'Profile04' },
          { name: 'Profile 05', component: 'Profile05' },
          { name: 'Profile 06', component: 'Profile06' },
          { name: 'Profile 07', component: 'Profile07' },
          { name: 'Profile 08', component: 'Profile08' },
        ],
      },
      {
        title: 'Panneaux de Propriétés',
        icon: PropertyPanelsIcon,
        to: StaticPagesRoutes.LibraryPropertyPanelsPage,
        components: [
          { name: 'Property Panel 00', component: 'PropertyPanel00' },
          { name: 'Property Panel 01', component: 'PropertyPanel01' },
          { name: 'Property Panel 02', component: 'PropertyPanel02' },
          { name: 'Property Panel 03', component: 'PropertyPanel03' },
        ],
      },
      {
        title: 'Paramètres',
        icon: SettingsIcon,
        to: StaticPagesRoutes.LibrarySettingsPage,
        components: [
          {
            name: 'Setting Authentication',
            component: 'SettingAuthentication',
          },
          { name: 'Setting Billing', component: 'SettingBilling' },
          {
            name: 'Setting Billing Seats',
            component: 'SettingBillingSeats',
          },
          {
            name: 'Setting Billing Usage',
            component: 'SettingBillingUsage',
          },
          {
            name: 'Setting Notification',
            component: 'SettingNotification',
          },
          {
            name: 'Setting Notification Checkbox',
            component: 'SettingNotificationCheckbox',
          },
          {
            name: 'Setting Notification Social',
            component: 'SettingNotificationSocial',
          },
          { name: 'Setting Profile', component: 'SettingProfile' },
          {
            name: 'Setting Profile Minimal',
            component: 'SettingProfileMinimal',
          },
          {
            name: 'Setting Profile with Theme',
            component: 'SettingProfileWithTheme',
          },
          { name: 'Setting Team 01', component: 'SettingTeam01' },
          { name: 'Setting Team 02', component: 'SettingTeam02' },
          { name: 'Setting Team 03', component: 'SettingTeam03' },
        ],
      },
      {
        title: 'Partage',
        icon: SharingIcon,
        to: StaticPagesRoutes.LibrarySharingPage,
        components: [
          { name: 'Sharing 00', component: 'Sharing00' },
          { name: 'Sharing 01', component: 'Sharing01' },
          { name: 'Sharing 02', component: 'Sharing02' },
          { name: 'Sharing 03', component: 'Sharing03' },
          { name: 'Sharing 04', component: 'Sharing04' },
          { name: 'Sharing 05', component: 'Sharing05' },
          { name: 'Sharing 06', component: 'Sharing06' },
        ],
      },
      {
        title: 'Fonctionnalités',
        icon: FeaturesIcon,
        to: StaticPagesRoutes.LibraryFeaturePage,
        components: [
          { name: 'Feature 01', component: 'Feature01' },
          { name: 'Feature 02', component: 'Feature02' },
          { name: 'Feature 03', component: 'Feature03' },
          { name: 'Feature 04', component: 'Feature04' },
          { name: 'Feature 05', component: 'Feature05' },
          { name: 'Feature 06', component: 'Feature06' },
          { name: 'Feature 07', component: 'Feature07' },
          { name: 'Feature 08', component: 'Feature08' },
          { name: 'Feature 10', component: 'Feature10' },
          {
            name: 'Feature Bento Grid 01',
            component: 'FeatureBentoGrid01',
          },
          {
            name: 'Feature Bento Grid 02',
            component: 'FeatureBentoGrid02',
          },
        ],
      },
      {
        title: 'Barres Latérales',
        icon: SidebarsIcon,
        to: StaticPagesRoutes.LibrarySidebarsPage,
        components: [],
      },
    ],
  },
  {
    title: 'Marketing',
    icon: LuRocket,
    sections: [
      {
        title: 'Banners',
        icon: BannerIcon,
        to: '/library/marketing/banners',
        components: [],
      },
      {
        title: 'Blog',
        icon: BlogIcon,
        to: '/library/marketing/blog',
        components: [],
      },
      {
        title: 'Carrières',
        icon: CareersIcon,
        to: '/library/marketing/careers',
        components: [],
      },
      {
        title: 'Contact',
        icon: ContactIcon,
        to: '/library/marketing/contact',
        components: [],
      },
      {
        title: 'CTA',
        icon: CtaIcon,
        to: '/library/marketing/cta',
        components: [],
      },
      {
        title: 'FAQ',
        icon: FaqIcon,
        to: '/library/marketing/faq',
        components: [],
      },
      {
        title: 'Fonctionnalités',
        icon: FeaturesIcon,
        to: '/library/marketing/features',
        components: [],
      },
      {
        title: 'Pieds de page',
        icon: FootersIcon,
        to: '/library/marketing/footers',
        components: [],
      },
      {
        title: "Centre d'aide",
        icon: HelpCenterIcon,
        to: StaticPagesRoutes.LibraryHelpCenterPage,
        components: [
          {
            name: 'Help Center section 01',
            component: 'HelpCenterSection01',
          },
        ],
      },
      {
        title: 'Héros',
        icon: HeroesIcon,
        to: '/library/marketing/heroes',
        components: [],
      },
      {
        title: 'Logos',
        icon: LogosIcon,
        to: '/library/marketing/logos',
        components: [],
      },
      {
        title: 'Tarification',
        icon: PricingIcon,
        to: '/library/marketing/pricing',
        components: [],
      },
      {
        title: 'Statistiques',
        icon: StatsIcon,
        to: '/library/marketing/stats',
        components: [],
      },
      {
        title: 'Équipes',
        icon: TeamsIcon,
        to: '/library/marketing/teams',
        components: [],
      },
      {
        title: 'Témoignages',
        icon: TestimonialsIcon,
        to: '/library/marketing/testimonials',
        components: [],
      },
      {
        title: 'Mises en page',
        icon: LayoutsIcon,
        to: '/library/marketing/layouts',
        components: [],
      },
    ],
  },
  {
    title: 'E-commerce',
    icon: LuShoppingCart,
    sections: [
      {
        title: 'Catégories de produits',
        icon: ProductCategoriesIcon,
        to: '/library/ecommerce/product-categories',
        components: [],
      },
      {
        title: 'Grille de produits',
        icon: ProductGridIcon,
        to: '/library/ecommerce/product-grid',
        components: [],
      },
      {
        title: 'Avis produits',
        icon: ProductReviewsIcon,
        to: '/library/ecommerce/product-reviews',
        components: [],
      },
      {
        title: 'Paniers',
        icon: ShoppingCartsIcon,
        to: '/library/ecommerce/shopping-carts',
        components: [],
      },
      {
        title: "Offres d'inscription",
        icon: StoreSignupOffersIcon,
        to: '/library/ecommerce/store-signup-offers',
        components: [],
      },
    ],
  },
  {
    title: 'General',
    icon: LuComponent,
    sections: [
      {
        title: 'Cartes',
        icon: CardsIcon,
        to: '/library/general/cards',
        components: [],
      },
      {
        title: 'Éléments',
        icon: ElementsIcon,
        to: '/library/general/elements',
        components: [],
      },
      {
        title: 'Mises en page',
        icon: LayoutsIcon,
        to: '/library/general/layouts',
        components: [],
      },
      {
        title: 'Barres de navigation',
        icon: NavbarsIcon,
        to: StaticPagesRoutes.LibraryNavBarsPage,
        components: [
          {
            name: 'Navbar Island',
            component: 'NavbarIsland',
          },
          {
            name: 'Navbar Multi Level',
            component: 'NavbarMultiLevel',
          },
          {
            name: 'Navbar With Call To Action',
            component: 'NavbarWithCallToAction',
          },
          {
            name: 'Navbar With Centered Search',
            component: 'NavbarWithCenteredSearch',
          },
          {
            name: 'Navbar With Search',
            component: 'NavbarWithSearch',
          },
        ],
      },
    ],
  },
]

interface SectionCardProps {
  title: string
  icon: IconType
  to: string
  components: {
    name: string
    component: string
  }[]
}

const SectionCard = ({
  title,
  icon: Icon,
  to,
  components,
}: SectionCardProps) => (
  <Link asChild _hover={{ textDecoration: 'none' }} w="100%" h="100%">
    <RouterLink to={to}>
      <Box
        p="6"
        bg={useColorModeValue('white', 'gray.800')}
        rounded="xl"
        borderWidth="1px"
        borderColor="gray.200"
        height="100%"
        w="100%"
        display="flex"
        flexDirection="column"
        _hover={{
          transform: 'translateY(-2px)',
          shadow: 'lg',
          borderColor: 'blue.500',
        }}
        transition="all 0.2s"
      >
        <Flex direction="column" align="center" gap="3" mb="4" w="100%">
          <Icon />
          <Heading size="md" color={useColorModeValue('gray.800', 'white')}>
            {title}
          </Heading>
          {components.length} blocks
        </Flex>
      </Box>
    </RouterLink>
  </Link>
)

export const LibraryView = () => {
  return (
    <VStack gap={8} align="stretch" mt={10}>
      <Container>
        <Heading size="2xl">Bibliothèque</Heading>
      </Container>
      <Container maxW="container.xl">
        <Stack gap={12}>
          {categories.map((category) => (
            <Box key={category.title}>
              <Flex
                align="center"
                gap={3}
                mb={6}
                position="sticky"
                top="75px"
                bg={useColorModeValue('white', 'gray.700')}
                py={4}
                zIndex={1}
              >
                <Box
                  p={2}
                  borderRadius="md"
                  bg={useColorModeValue('yellow.50', 'yellow.400')}
                  color={useColorModeValue('yellow.500', 'gray.800')}
                >
                  <category.icon size={24} />
                </Box>
                <Heading size="lg">{category.title}</Heading>
              </Flex>
              <Grid templateColumns="repeat(12, 1fr)" gap={6}>
                {category.sections.map((section) => (
                  <GridItem
                    key={section.title}
                    colSpan={{ base: 12, md: 6, lg: 4 }}
                  >
                    <SectionCard
                      title={section.title}
                      icon={section.icon}
                      to={section.to}
                      components={section.components}
                    />
                  </GridItem>
                ))}
              </Grid>
            </Box>
          ))}
        </Stack>
      </Container>
    </VStack>
  )
}
