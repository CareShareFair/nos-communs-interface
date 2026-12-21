import { Stack } from '@chakra-ui/react'

import { UserBookingsSection } from '@/components/views/HomeView/AuthenticatedContent/UserBookingsSection'
import { PendingCommunityRequestsSection } from '@/components/views/pooling/Search/edge/PendingCommunityRequestsSection'
import { BienDemarrerCarte } from '@/nosCommuns/bienDemarrer/BienDemarrerCarte'

import { MyCommunitiesSection } from './MyCommunitiesSection'
import { NewMaterialsSection } from './NewMaterialsSection'
import { PopularCategoriesSection } from './PopularCategoriesSection'
import { SearchHomeHero } from './SearchHomeHero'
import { useSearchHome } from './useSearchHome'

/**
 * Connected home behind the `new-search` flag: the empty search. It says for whom and where the
 * search runs and how many materials that gives, offers the popular categories and my
 * communities as one-click searches, and keeps the latest materials and my bookings, in one
 * centred column whose sections all share the same heading (`SearchHomeSection`). Without an
 * active membership, the « Bien démarrer » card (Nos Communs) says what to do next instead.
 */
export const SearchHome = () => {
  const home = useSearchHome()

  return (
    <Stack
      w="full"
      maxW="1200px"
      mx="auto"
      px={{ base: 4, md: 6 }}
      pt={{ base: 5, md: 10 }}
      pb={{ base: 8, md: 20 }}
      gap={{ base: 7, md: 10 }}
    >
      <SearchHomeHero
        firstname={home.firstname}
        forName={home.forName}
        total={home.total}
        loading={home.facetsLoading}
        showContext={home.isMember}
      />
      {/* Nos Communs : la carte « Bien démarrer » porte les demandes en attente d'un
          nouvel inscrit ; un membre garde la liste des demandes vers d'autres communautés. */}
      <BienDemarrerCarte />
      {home.isMember && <PendingCommunityRequestsSection />}
      {home.isMember && (
        <PopularCategoriesSection
          categories={home.categories}
          loading={home.facetsLoading}
        />
      )}
      <NewMaterialsSection
        isMember={home.isMember}
        forWho={home.forWho}
        requestContextIri={home.requestContextIri}
      />
      {home.isMember && (
        <MyCommunitiesSection
          communities={home.communities}
          loading={home.communitiesLoading}
        />
      )}
      {home.isMember && <UserBookingsSection layout="section" />}
    </Stack>
  )
}
