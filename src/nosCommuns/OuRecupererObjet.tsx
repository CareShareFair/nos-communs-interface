/**
 * Nos Communs (étude parcours, lot A, décision du 14 déc. 2026) : bloc « Où récupérer
 * l'objet » sur la page d'une réservation confirmée.
 *
 * Ce bloc ne montre que ce que l'API renvoie : l'adresse écrite du lieu de retrait et les
 * « Indications pour le retrait » sont protégées (MaterialVoter::PICKUP_PLACE) et ne
 * reviennent qu'au propriétaire et aux personnes dont la demande a été acceptée. Le point
 * GPS n'est jamais utilisé : sans adresse écrite, le bloc dit que le prêteur indiquera le
 * lieu dans la conversation. Il n'apparaît plus une fois l'objet rendu.
 *
 * Le lien « Voir sur la carte » ouvre OpenStreetMap seulement si l'on clique (mention dans la page
 * Confidentialité).
 */
import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { Box, HStack, Icon, Link, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuExternalLink, LuMapPin } from 'react-icons/lu'

type Lieu = {
  id: string
  address?: string | null
  postalCode?: string | null
  city?: string | null
  preciseLocation?: string | null
}

type Aretes = { edges?: Array<{ node?: Lieu | null } | null> | null } | null

type Reponse = {
  materialBooking?: {
    id: string
    status: string
    instances?: Aretes
    material?: { id: string; instances?: Aretes } | null
  } | null
}

const LIEU = `id address postalCode city preciseLocation`

export const NOS_COMMUNS_OU_RECUPERER: TypedDocumentNode<
  Reponse,
  { id: string }
> = gql`
  query nosCommunsOuRecuperer($id: ID!) {
    materialBooking(id: $id) {
      id
      status
      instances(first: 5) { edges { node { ${LIEU} } } }
      material {
        id
        instances { edges { node { ${LIEU} } } }
      }
    }
  }
`

const lieux = (aretes: Aretes | undefined): Lieu[] =>
  (aretes?.edges ?? []).flatMap((e) => (e?.node ? [e.node] : []))

/** Le premier lieu qui a une adresse écrite : d'abord les unités réservées, puis l'objet. */
export function choisirLieu(reponse: Reponse | undefined): Lieu | null {
  const booking = reponse?.materialBooking
  if (!booking) return null
  const candidats = [
    ...lieux(booking.instances),
    ...lieux(booking.material?.instances),
  ]
  return candidats.find((l) => l.address?.trim()) ?? null
}

export function adresseComplete(lieu: Lieu): string {
  const ville = [lieu.postalCode, lieu.city].filter(Boolean).join(' ')
  return [lieu.address?.trim(), ville].filter(Boolean).join(', ')
}

export const OuRecupererObjet = ({
  bookingId,
  status,
}: {
  bookingId: string
  status: string
}) => {
  const { t } = useTranslation()
  const confirmee = status === 'confirmed'
  const { data, loading, error } = useQuery(NOS_COMMUNS_OU_RECUPERER, {
    variables: { id: bookingId },
    skip: !confirmee,
    fetchPolicy: 'cache-and-network',
  })

  // Échec de chargement : ne rien dire plutôt qu'un faux « lieu non indiqué ».
  if (!confirmee || loading || error) return null

  const lieu = choisirLieu(data)
  const adresse = lieu ? adresseComplete(lieu) : ''

  return (
    <Box
      mt={4}
      p={4}
      borderRadius="lg"
      borderWidth="1px"
      bg="bg.subtle"
      data-testid="nos-communs-ou-recuperer"
    >
      <HStack gap={2} mb={2}>
        <Icon color="fg.muted">
          <LuMapPin />
        </Icon>
        <Text fontWeight="semibold" fontSize="md">
          {t('nosCommuns.ouRecuperer.titre')}
        </Text>
      </HStack>
      {lieu && adresse ? (
        <Stack gap={2} fontSize="md">
          <Text>{adresse}</Text>
          {lieu.preciseLocation?.trim() ? (
            <Text color="fg.muted">
              {t('nosCommuns.ouRecuperer.indications', {
                indications: lieu.preciseLocation.trim(),
              })}
            </Text>
          ) : null}
          <Link
            href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(adresse)}`}
            target="_blank"
            rel="noopener noreferrer"
            fontWeight="medium"
          >
            {t('nosCommuns.ouRecuperer.itineraire')}
            <LuExternalLink />
          </Link>
          <Text fontSize="sm" color="fg.muted">
            {t('nosCommuns.ouRecuperer.prive')}
          </Text>
        </Stack>
      ) : (
        <Text fontSize="md">{t('nosCommuns.ouRecuperer.sansAdresse')}</Text>
      )}
    </Box>
  )
}
