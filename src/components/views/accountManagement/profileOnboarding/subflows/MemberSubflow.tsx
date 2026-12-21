import { useQuery } from '@apollo/client/react'
import {
  Box,
  Button,
  Heading,
  HStack,
  Input,
  SimpleGrid,
  Spinner,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LuSearch } from 'react-icons/lu'
import { useDebounce } from 'react-use'

import { CommunityCard } from '@/components/molecules/Cards/CommunityCard/CommunityCard'
import { RequestToJoinButton } from '@/components/molecules/Circles/RequestToJoinButton'
import { useRequestToJoinCommunities } from '@/components/molecules/Circles/useRequestToJoinCommunities'
import { DiscoverCommunitiesDocument } from '@/graphql/api/generated'

interface MemberSubflowProps {
  /** Called when the member finishes (or skips) the whole sub-flow. */
  onComplete: () => void
}

/**
 * Free search of communities to request to join (optional).
 *
 * Nos Communs (14 déc. 2026) : c'est désormais la seule étape de « Je participe ». L'étape
 * « Ajoutez votre premier matériel » est retirée : le catalogue de modèles est vide ici, ses
 * boutons étaient invisibles sur téléphone, et un objet ajouté avant d'être membre n'est
 * prêté à personne. Ajouter un objet est proposé après l'acceptation (carte « Bien démarrer »).
 */
const JoinStep = ({ onFinish }: { onFinish: () => void }) => {
  const { t } = useTranslation()

  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  useDebounce(() => setDebouncedSearchTerm(searchTerm), 400, [searchTerm])

  const { isPending, isRequesting, requestToJoin, hasRequested } =
    useRequestToJoinCommunities()

  const { data, loading } = useQuery(DiscoverCommunitiesDocument, {
    variables: { first: 12, searchTerms: debouncedSearchTerm || '' },
  })

  const communities = useMemo(
    () =>
      data?.circles?.edges
        ?.map((edge) => edge.node)
        .filter((node): node is NonNullable<typeof node> => Boolean(node)) ??
      [],
    [data]
  )

  return (
    <Stack gap="6" w="full" maxW="6xl" mx="auto">
      <Stack gap="1">
        <Heading size={{ base: 'xl', md: '2xl' }}>
          {t('register.wizard.profiles.member.join.title')}
        </Heading>
        <Text color="fg.muted">
          {t('register.wizard.profiles.member.join.description')}
        </Text>
      </Stack>

      <Box position="relative">
        <Input
          size="lg"
          aria-label={t(
            'register.wizard.profiles.member.join.searchPlaceholder'
          )}
          placeholder={t(
            'register.wizard.profiles.member.join.searchPlaceholder'
          )}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
        />
        <Box
          position="absolute"
          right="3"
          top="50%"
          transform="translateY(-50%)"
        >
          <LuSearch />
        </Box>
      </Box>

      {loading ? (
        <HStack justify="center" py="8">
          <Spinner />
        </HStack>
      ) : communities.length === 0 ? (
        <Text color="fg.muted" textAlign="center" py="8">
          {t('register.wizard.profiles.member.join.empty')}
        </Text>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="6">
          {communities.map((circle) => (
            <CommunityCard
              key={circle.id}
              circle={circle}
              isFullHeight
              // Onboarding runs in a full-screen dialog: a card link would swap the route
              // underneath it and strand the user on a screen that never changes.
              disableNavigation
              footer={
                <RequestToJoinButton
                  circleId={circle.id}
                  circleName={circle.name}
                  isPending={isPending(circle.id)}
                  isRequesting={isRequesting(circle.id)}
                  onRequest={requestToJoin}
                />
              }
            />
          ))}
        </SimpleGrid>
      )}

      {/* Nos Communs : le bouton reste en bas de l'écran pendant le défilement (collé au bas
          de la zone qui défile, dans la page et non au-dessus d'elle). */}
      <HStack
        justify="flex-end"
        position="sticky"
        bottom="0"
        bg="bg.panel"
        py="3"
        borderTopWidth="1px"
        // Au-dessus du pied des cartes de communauté (zIndex 2, bouton
        // « Demander à rejoindre ») qui défilent dessous.
        zIndex="docked"
      >
        <Button
          size="lg"
          rounded="full"
          colorPalette="brand"
          onClick={onFinish}
        >
          {hasRequested
            ? t('register.wizard.profiles.member.join.finish')
            : t('register.wizard.profiles.skip')}
        </Button>
      </HStack>
    </Stack>
  )
}

/**
 * "Je participe" sub-flow: request to join communities (skippable, no dead-end for an
 * isolated new user).
 */
export const MemberSubflow = ({ onComplete }: MemberSubflowProps) => (
  <JoinStep onFinish={onComplete} />
)
