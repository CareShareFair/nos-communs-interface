/**
 * Nos Communs (14 déc. 2026, « première expérience ») : carte « Bien démarrer » en haut de
 * l'accueil d'un nouvel inscrit, et au-dessus de la liste des communautés sur `/pooling`.
 *
 * Elle répond à une seule question, « Que faire maintenant ? », selon l'état du compte :
 * aucune demande (des communautés à rejoindre), invitation reçue, demande en attente,
 * demande refusée, puis, une fois membre, les premiers pas (voir les objets, en ajouter un),
 * avec « Masquer ». Rien n'est écrit côté serveur : la carte lit les adhésions existantes.
 *
 * Volontairement sans « Annuler la demande » : une nouvelle demande faite après une
 * annulation n'avertit pas le responsable (AskToJoinCircleResolver, reApply).
 */
import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import {
  Avatar,
  Box,
  Button,
  Circle,
  Flex,
  Heading,
  HStack,
  Link as ChakraLink,
  Stack,
  Text,
} from '@chakra-ui/react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LuCheck,
  LuChevronDown,
  LuChevronUp,
  LuClock,
  LuMail,
  LuPlus,
  LuSearch,
} from 'react-icons/lu'

import { useAuth } from '@/auth/useAuth'
import { RequestToJoinButton } from '@/components/molecules/Circles/RequestToJoinButton'
import { useRequestToJoinCommunities } from '@/components/molecules/Circles/useRequestToJoinCommunities'
import { useContext } from '@/hooks/useContext'
import { PAGE_AIDE } from '@/nosCommuns/aide/parcoursAide'
import { CommunitiesRoutes, PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

import {
  type CommunauteResumee,
  type Demande,
  etatBienDemarrer,
  noterMasquee,
  noterVue,
  repereMasquee,
  repereVue,
} from './etatBienDemarrer'
import { useMesDemandes, useRafraichirAdhesion } from './mesDemandes'

const TITRE_ID = 'nos-communs-bien-demarrer'
const NOMBRE_PROPOSITIONS = 3

type ReponsePropositions = {
  circles?: {
    edges?: Array<{ node?: CommunauteResumee | null } | null> | null
  } | null
}

export const NOS_COMMUNS_PROPOSITIONS: TypedDocumentNode<
  ReponsePropositions,
  { first: number }
> = gql`
  query nosCommunsPropositionsCommunautes($first: Int) {
    circles(first: $first, searchTerms: "", order: { name: "asc" }) {
      edges {
        node {
          id
          slug
          name
          city
          logo {
            id
            contentUrl
          }
        }
      }
    }
  }
`

type Props = {
  /**
   * Sur `/pooling`, la liste complète des communautés est déjà juste en dessous : la carte
   * n'en propose pas d'autres et renvoie vers cette liste.
   */
  listeEnDessous?: boolean
}

export function BienDemarrerCarte({ listeEnDessous = false }: Props) {
  const { t } = useTranslation()
  const auth = useAuth()
  const { isCircle } = useContext()
  const userId = auth.user?.id ?? null

  const communauteActive = useMemo<CommunauteResumee | null>(() => {
    const edge = (auth.user?.circleMemberships?.edges ?? []).find(
      (e) => e?.node?.status === 'ok' && e?.node?.circle
    )
    const circle = edge?.node?.circle
    return circle
      ? { id: circle.id, slug: circle.slug, name: circle.name }
      : null
  }, [auth.user?.circleMemberships?.edges])
  const { demandes, pret } = useMesDemandes({ actif: !communauteActive })
  // Une demande acceptée ailleurs (par le responsable) apparaît sans se reconnecter.
  useRafraichirAdhesion(Boolean(userId) && !communauteActive)

  // Repères lus après le premier rendu (le navigateur seul les connaît).
  const [reperes, setReperes] = useState<{
    vue: boolean
    masquee: boolean
  } | null>(null)
  useEffect(() => {
    if (userId) {
      setReperes({ vue: repereVue(userId), masquee: repereMasquee(userId) })
    }
  }, [userId])

  const etat =
    reperes && pret
      ? etatBienDemarrer({
          communauteActive,
          demandes,
          vueAvantAdhesion: reperes.vue,
          masquee: reperes.masquee,
        })
      : null

  // Un compte vu ici avant d'être membre verra, une fois accepté, ses premiers pas.
  const etape = etat?.etape
  useEffect(() => {
    if (userId && etape && etape !== 'bienvenue' && !reperes?.vue) {
      noterVue(userId)
    }
  }, [userId, etape, reperes?.vue])

  if (!auth.user || isCircle || !etat) {
    return null
  }

  const masquer = () => {
    if (userId) {
      noterMasquee(userId)
    }
    setReperes((r) => (r ? { ...r, masquee: true } : r))
  }

  const membre = etat.etape === 'bienvenue'

  return (
    <Box
      as="section"
      aria-labelledby={TITRE_ID}
      w="full"
      maxW="3xl"
      mx="auto"
      rounded="2xl"
      borderWidth="2px"
      borderColor="brand.solid"
      bg="bg.panel"
      shadow="md"
      p={{ base: 4, md: 6 }}
      data-testid="bien-demarrer"
    >
      <Stack gap="5">
        <Stack gap="1">
          <Heading id={TITRE_ID} as="h2" size={{ base: 'xl', md: '2xl' }}>
            {t('nosCommuns.bienDemarrer.titre')}
          </Heading>
          <Text color="fg.muted">{t('nosCommuns.bienDemarrer.intro')}</Text>
        </Stack>

        <Stack as="ol" gap="4" listStyleType="none" m="0" p="0">
          <Etape
            numero={1}
            faite
            titre={t('nosCommuns.bienDemarrer.etapes.compte')}
          />
          <Etape
            numero={2}
            faite={membre}
            enCours={!membre}
            titre={t('nosCommuns.bienDemarrer.etapes.rejoindre')}
          >
            {etat.etape === 'rejoindre' && (
              <Rejoindre listeEnDessous={listeEnDessous} exclues={demandes} />
            )}
            {etat.etape === 'invitation' && (
              <Invitations invitations={etat.invitations} />
            )}
            {etat.etape === 'attente' && <EnAttente demandes={etat.demandes} />}
            {etat.etape === 'refusee' && (
              <Stack gap="3">
                {etat.refusees.map((d) => (
                  <Text key={d.id}>
                    {t('nosCommuns.bienDemarrer.refusee.texte', {
                      nom: d.communaute.name,
                    })}
                  </Text>
                ))}
                <Rejoindre listeEnDessous={listeEnDessous} exclues={demandes} />
              </Stack>
            )}
          </Etape>
          {/* Décision du propriétaire : ajouter un objet est possible sans communauté (il sera prêté
              une fois partagé) ; on le propose donc tout de suite, pas seulement après. */}
          <Etape
            numero={3}
            enCours
            titre={t('nosCommuns.bienDemarrer.etapes.preter')}
          >
            {etat.etape === 'bienvenue' ? (
              <Bienvenue communaute={etat.communaute} />
            ) : (
              <AjouterTout />
            )}
          </Etape>
        </Stack>

        <Flex
          gap="3"
          justify="space-between"
          align="center"
          wrap="wrap"
          borderTopWidth="1px"
          pt="4"
        >
          <Text textStyle="sm" color="fg.muted">
            {t('nosCommuns.bienDemarrer.aide')}{' '}
            <ChakraLink variant="underline" fontWeight="semibold" asChild>
              <Link to={PAGE_AIDE}>
                {t('nosCommuns.bienDemarrer.aideAction')}
              </Link>
            </ChakraLink>
          </Text>
          {membre && (
            <Button variant="ghost" size="sm" onClick={masquer}>
              {t('nosCommuns.bienDemarrer.masquer')}
            </Button>
          )}
        </Flex>
      </Stack>
    </Box>
  )
}

function Etape({
  numero,
  titre,
  faite = false,
  enCours = false,
  children,
}: {
  numero: number
  titre: string
  faite?: boolean
  enCours?: boolean
  children?: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Box as="li">
      <HStack gap="3" align="flex-start">
        <Circle
          size="8"
          flexShrink={0}
          bg={faite ? 'green.solid' : enCours ? 'brand.solid' : 'bg.muted'}
          color={faite ? 'white' : enCours ? 'brand.contrast' : 'fg.muted'}
          fontWeight="bold"
          aria-hidden
        >
          {faite ? <LuCheck /> : numero}
        </Circle>
        <Stack gap="2" flex="1" minW={0} pt="1">
          <Text
            fontWeight="semibold"
            fontSize={{ base: 'md', md: 'lg' }}
            color={faite ? 'fg.muted' : 'fg'}
          >
            {titre}
            {faite && (
              <Text as="span" srOnly>
                {` (${t('nosCommuns.bienDemarrer.fait')})`}
              </Text>
            )}
          </Text>
          {children}
        </Stack>
      </HStack>
    </Box>
  )
}

function AjouterTout() {
  const { t } = useTranslation()
  return (
    <Stack gap="3">
      <Text>{t('nosCommuns.bienDemarrer.preter.texte')}</Text>
      <Button
        variant="outline"
        size="lg"
        rounded="full"
        alignSelf="flex-start"
        asChild
      >
        <Link to={PoolingRoutes.New}>
          <LuPlus />
          {t('nosCommuns.bienDemarrer.preter.ajouter')}
        </Link>
      </Button>
    </Stack>
  )
}

function Rejoindre({
  listeEnDessous,
  exclues,
}: {
  listeEnDessous: boolean
  /** Communautés déjà demandées (même refusées) : ne pas les reproposer. */
  exclues: Demande[]
}) {
  const { t } = useTranslation()
  const [introuvable, setIntrouvable] = useState(false)
  const { isPending, isRequesting, requestToJoin } =
    useRequestToJoinCommunities()
  const { data, loading } = useQuery(NOS_COMMUNS_PROPOSITIONS, {
    // Quelques-unes de plus, pour en garder 3 une fois retirées celles déjà demandées.
    variables: { first: NOMBRE_PROPOSITIONS + exclues.length },
    skip: listeEnDessous,
  })
  const dejaDemandees = new Set(exclues.map((d) => d.communaute.id))
  const propositions = (data?.circles?.edges ?? [])
    .flatMap((e) => (e?.node && !dejaDemandees.has(e.node.id) ? [e.node] : []))
    .slice(0, NOMBRE_PROPOSITIONS)

  return (
    <Stack gap="3">
      <Text>{t('nosCommuns.bienDemarrer.rejoindre.texte')}</Text>

      {listeEnDessous ? (
        <Text fontWeight="semibold">
          {t('nosCommuns.bienDemarrer.rejoindre.enDessous')}
        </Text>
      ) : loading && propositions.length === 0 ? null : propositions.length ===
        0 ? (
        <Text color="fg.muted">
          {t('nosCommuns.bienDemarrer.rejoindre.aucune')}
        </Text>
      ) : (
        <Stack gap="2">
          {propositions.map((c) => (
            <Flex
              key={c.id}
              gap="3"
              align="center"
              wrap="wrap"
              borderWidth="1px"
              rounded="xl"
              p="3"
            >
              <HStack gap="3" flex="1" minW="12rem">
                <Avatar.Root size="md" shape="rounded">
                  <Avatar.Fallback name={c.name} />
                  {c.logo?.contentUrl ? (
                    <Avatar.Image src={c.logo.contentUrl} alt="" />
                  ) : null}
                </Avatar.Root>
                <Stack gap="0" minW={0}>
                  <ChakraLink fontWeight="semibold" asChild>
                    <Link
                      to={generatePath(CommunitiesRoutes.Show, {
                        slug: c.slug,
                      })}
                    >
                      {c.name}
                    </Link>
                  </ChakraLink>
                  {c.city ? (
                    <Text textStyle="sm" color="fg.muted">
                      {c.city}
                    </Text>
                  ) : null}
                </Stack>
              </HStack>
              <Box flexShrink={0}>
                <RequestToJoinButton
                  circleId={c.id}
                  circleName={c.name}
                  isPending={isPending(c.id)}
                  isRequesting={isRequesting(c.id)}
                  onRequest={requestToJoin}
                />
              </Box>
            </Flex>
          ))}
          <Button variant="outline" size="lg" rounded="full" asChild>
            <Link to={CommunitiesRoutes.Discover}>
              <LuSearch />
              {t('nosCommuns.bienDemarrer.rejoindre.toutes')}
            </Link>
          </Button>
        </Stack>
      )}

      <Box>
        <Button
          variant="plain"
          px="0"
          onClick={() => setIntrouvable((v) => !v)}
          aria-expanded={introuvable}
        >
          {introuvable ? <LuChevronUp /> : <LuChevronDown />}
          {t('nosCommuns.bienDemarrer.rejoindre.introuvable')}
        </Button>
        {introuvable && (
          <Stack gap="2" pl="6">
            <Text>
              {t('nosCommuns.bienDemarrer.rejoindre.introuvableTexte')}
            </Text>
            <ChakraLink variant="underline" asChild>
              <Link to={CommunitiesRoutes.New}>
                {t('nosCommuns.bienDemarrer.rejoindre.creer')}
              </Link>
            </ChakraLink>
          </Stack>
        )}
      </Box>
    </Stack>
  )
}

function dateCourte(date: string | null | undefined, langue: string) {
  if (!date) return null
  const d = new Date(date)
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString(langue, { day: 'numeric', month: 'long' })
}

function EnAttente({ demandes }: { demandes: Demande[] }) {
  const { t, i18n } = useTranslation()
  return (
    <Stack gap="3">
      {demandes.map((d) => {
        const date = dateCourte(d.date, i18n.language)
        return (
          <HStack key={d.id} gap="3" align="flex-start">
            <Box pt="1" color="fg.muted" aria-hidden>
              <LuClock />
            </Box>
            <Stack gap="0">
              <Text fontWeight="semibold">
                {date
                  ? t('nosCommuns.bienDemarrer.attente.titreDate', {
                      nom: d.communaute.name,
                      date,
                    })
                  : t('nosCommuns.bienDemarrer.attente.titre', {
                      nom: d.communaute.name,
                    })}
              </Text>
              <ChakraLink variant="underline" textStyle="sm" asChild>
                <Link
                  to={generatePath(CommunitiesRoutes.Show, {
                    slug: d.communaute.slug,
                  })}
                >
                  {t('nosCommuns.bienDemarrer.attente.voir')}
                </Link>
              </ChakraLink>
            </Stack>
          </HStack>
        )
      })}
      <Text color="fg.muted">{t('nosCommuns.bienDemarrer.attente.texte')}</Text>
    </Stack>
  )
}

function Invitations({ invitations }: { invitations: Demande[] }) {
  const { t } = useTranslation()
  return (
    <Stack gap="3">
      {invitations.map((d) => (
        <HStack key={d.id} gap="3" align="flex-start">
          <Box pt="1" color="brand.fg" aria-hidden>
            <LuMail />
          </Box>
          <Text fontWeight="semibold">
            {t('nosCommuns.bienDemarrer.invitation.texte', {
              nom: d.communaute.name,
            })}
          </Text>
        </HStack>
      ))}
      <Button
        colorPalette="brand"
        size="lg"
        rounded="full"
        alignSelf="flex-start"
        asChild
      >
        <Link to={CommunitiesRoutes.MyCommunities}>
          {t('nosCommuns.bienDemarrer.invitation.voir')}
        </Link>
      </Button>
    </Stack>
  )
}

function Bienvenue({ communaute }: { communaute: CommunauteResumee }) {
  const { t } = useTranslation()
  return (
    <Stack gap="3">
      <Text fontWeight="semibold">
        {t('nosCommuns.bienDemarrer.bienvenue.titre', { nom: communaute.name })}
      </Text>
      <Text>{t('nosCommuns.bienDemarrer.bienvenue.texte')}</Text>
      <Flex gap="3" wrap="wrap">
        <Button colorPalette="brand" size="lg" rounded="full" asChild>
          <Link to={PoolingRoutes.Search}>
            <LuSearch />
            {t('nosCommuns.bienDemarrer.bienvenue.voirObjets')}
          </Link>
        </Button>
        <Button variant="outline" size="lg" rounded="full" asChild>
          <Link to={PoolingRoutes.New}>
            <LuPlus />
            {t('nosCommuns.bienDemarrer.bienvenue.ajouter')}
          </Link>
        </Button>
      </Flex>
    </Stack>
  )
}
