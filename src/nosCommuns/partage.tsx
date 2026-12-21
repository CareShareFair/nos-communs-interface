/**
 * Nos Communs (lot A de l'étude « Christine et Christian », 14 déc. 2026) :
 * signaler un objet publié qui n'est partagé avec aucune communauté.
 *
 * Choix du propriétaire du site : simple avertissement, jamais de blocage
 * (on peut enregistrer un objet d'abord et choisir avec qui le partager ensuite).
 *
 * Règle de l'API (MaterialVoter) : un objet est visible des membres d'une
 * communauté seulement si un tarif de cette communauté est activé. Sans tarif
 * de communauté activé, personne d'autre que son propriétaire ne le voit, sauf
 * s'il est « en vitrine publique ».
 */
import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { Box, HStack, Link as ChakraLink, Stack, Text } from '@chakra-ui/react'
import { useTranslation } from 'react-i18next'
import { LuEyeOff } from 'react-icons/lu'

import { PoolingRoutes } from '@/routes/_hooks/routes.enum'
import { generatePath, Link } from '@/routing'

type PricingEdges =
  | {
      edges?: Array<{
        node?: {
          enabled?: boolean | null
          circle?: { id: string } | null
        } | null
      } | null> | null
    }
  | null
  | undefined

/** Vrai si l'objet n'est partagé avec aucune communauté et n'est pas en vitrine. */
export function estPartageAvecPersonne(material: {
  pricings?: PricingEdges
  showcase?: boolean | null
}): boolean {
  if (material.showcase) return false
  const edges = material.pricings?.edges ?? []
  return !edges.some((edge) => edge?.node?.enabled && edge.node.circle?.id)
}

type ObjetsPubliesQuery = {
  myMaterials?: {
    edges?: Array<{
      node?: {
        id: string
        name?: string | null
        slug: string
        showcase?: boolean | null
        pricings?: PricingEdges
      } | null
    } | null> | null
  } | null
}

const OBJETS_PUBLIES: TypedDocumentNode<ObjetsPubliesQuery> = gql`
  query nosCommunsObjetsPubliesPartage {
    myMaterials(first: 50, status_list: ["published"]) {
      edges {
        node {
          id
          name
          slug
          showcase
          pricings(first: 50) {
            edges {
              node {
                enabled
                circle {
                  id
                }
              }
            }
          }
        }
      }
    }
  }
`

/**
 * Bandeau en haut de « Mon matériel » : les objets publiés que personne ne voit,
 * avec un lien vers chacun pour choisir une communauté.
 */
export function ObjetsNonPartagesBandeau() {
  const { t } = useTranslation()
  const { data } = useQuery(OBJETS_PUBLIES, {
    fetchPolicy: 'cache-and-network',
  })

  const objets = (data?.myMaterials?.edges ?? [])
    .map((edge) => edge?.node)
    .filter(
      (node): node is NonNullable<typeof node> =>
        Boolean(node) && estPartageAvecPersonne(node!)
    )

  if (objets.length === 0) return null

  return (
    <Box
      role="status"
      borderWidth="1px"
      borderColor="orange.300"
      bg="orange.50"
      color="gray.900"
      _dark={{
        bg: 'orange.950',
        borderColor: 'orange.700',
        color: 'orange.50',
      }}
      rounded="lg"
      p={4}
      mb={6}
    >
      <HStack align="flex-start" gap={3}>
        <Box pt={1} aria-hidden>
          <LuEyeOff />
        </Box>
        <Stack gap={1}>
          <Text fontWeight="bold">
            {t('nosCommuns.partage.bandeau.titre', { count: objets.length })}
          </Text>
          <Text fontSize="sm">
            {t('nosCommuns.partage.bandeau.explication')}
          </Text>
          <Stack as="ul" gap={1} ps={4} listStyleType="disc">
            {objets.map((objet) => (
              <li key={objet.id}>
                <ChakraLink asChild fontSize="sm" textDecoration="underline">
                  <Link
                    to={generatePath(PoolingRoutes.EditMyMaterial, {
                      slug: objet.slug,
                    })}
                  >
                    {objet.name || objet.slug}
                  </Link>
                </ChakraLink>
              </li>
            ))}
          </Stack>
        </Stack>
      </HStack>
    </Box>
  )
}
