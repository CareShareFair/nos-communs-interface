import { VStack } from '@chakra-ui/react'

import { useProfileActivation } from '@/auth/useProfileActivation'
import { FullScreenLoader } from '@/components/atoms/Loader/FullScreenLoader'
import { SearchHome } from '@/components/views/HomeView/SearchHome/SearchHome'
import { useNewSearchFeatureState } from '@/hooks/featureFlags'
import { useContext } from '@/hooks/useContext'
import { BienDemarrerCarte } from '@/nosCommuns/bienDemarrer/BienDemarrerCarte'

import { LatestMaterialsSection } from './LatestMaterialsSection'
import { SuggestedCommunitiesSection } from './SuggestedCommunitiesSection'
import { UserBookingsSection } from './UserBookingsSection'
import { WelcomeSection } from './WelcomeSection'

/**
 * Connected home: the empty search (`SearchHome`) behind the `new-search` flag, the current
 * welcome page otherwise. While the flag is still loading, a neutral loader waits for it (at
 * most once per page load, see `useNewSearchFeatureState`) rather than flashing one home and
 * then the other.
 */
export const AuthenticatedHomeContent = () => {
  const newSearch = useNewSearchFeatureState()
  const { isCircle } = useContext()
  const { hasMember } = useProfileActivation()

  if (newSearch === undefined) {
    return <FullScreenLoader />
  }

  if (newSearch) {
    return <SearchHome />
  }

  return (
    <VStack gap={{ base: 8, md: 12 }} align="stretch">
      <WelcomeSection />
      {/* Nos Communs : « que faire maintenant ? » pour un nouvel inscrit. Sans communauté,
          la carte remplace les réservations (vides) et les communautés suggérées. */}
      {!isCircle && <BienDemarrerCarte />}
      <LatestMaterialsSection />
      {(isCircle || hasMember) && <UserBookingsSection />}
      {!isCircle && hasMember && <SuggestedCommunitiesSection />}
    </VStack>
  )
}
