import { Container, Grid, GridItem } from '@chakra-ui/react'
import { ReactNode } from 'react'

import { CreateCommunityCTA } from '@/components/molecules/CTA/communities/CreateCommunityCTA'
import { CommunityCard_CommunityFragment } from '@/graphql/api/generated'
import { LigneCommunautePublique } from '@/nosCommuns/liste/LigneCommunautePublique'
import { ListeLignes } from '@/nosCommuns/liste/LigneListe'

type CommunitiesListProps = {
  communities: CommunityCard_CommunityFragment[]
  /** When set, replaces the default create-community CTA in the side column (desktop) and below the carousel (mobile). */
  aside?: ReactNode
  /** Sans effet depuis le passage en liste (Nos Communs, 17 décembre 2026). */
  useUniformGridCards?: boolean
  useCompactCardTitle?: boolean
  /** Optional content rendered under each community card (e.g. a join button). */
  cardFooter?: (community: CommunityCard_CommunityFragment) => ReactNode
}

/**
 * Single responsive layout tree so `aside` (e.g. heavy forms) is not remounted when
 * the breakpoint switches — previously `useBreakpointValue` returned two different JSX
 * trees and React destroyed/recreated `aside` children, duplicating network requests.
 */
export const CommunitiesList = ({
  communities,
  aside,
  cardFooter,
}: CommunitiesListProps) => {
  const asideContent = aside ?? <CreateCommunityCTA />

  return (
    <Container maxW="container.xl" py={10}>
      {/* Nos Communs : minmax(0, …) et minW={0} empêchent le carrousel (Swiper) d'élargir la
          colonne à sa propre largeur : sur téléphone, la page débordait à droite. */}
      <Grid
        templateColumns={{
          base: 'minmax(0, 1fr)',
          md: 'minmax(0, 3fr) minmax(0, 1fr)',
        }}
        gap={{ base: 4, md: 8 }}
      >
        <GridItem minW={0}>
          {/* Nos Communs (17 décembre 2026) : une ligne par communauté, sur téléphone comme sur
              PC (avant : un carrousel défilant de côté sur téléphone, une grille de cartes sur
              PC). Le bouton éventuel (« Demander à rejoindre ») reste au bout de la ligne. */}
          <ListeLignes>
            {communities.map((community) => (
              <li key={community.id}>
                <LigneCommunautePublique
                  communaute={community}
                  actions={cardFooter?.(community)}
                />
              </li>
            ))}
          </ListeLignes>
        </GridItem>
        <GridItem
          position={{ base: 'static', md: 'sticky' }}
          top={{ md: '100px' }}
          height="fit-content"
          minW={0}
          maxW="100%"
        >
          {asideContent}
        </GridItem>
      </Grid>
    </Container>
  )
}
