/**
 * Nos Communs : les demandes d'adhésion et invitations du compte connecté (en attente,
 * invitée, refusée). Le compte chargé par l'interface (`authUser.graphql`) ne contient que
 * les adhésions acceptées : ces états sont donc demandés ici.
 */
import { gql, type TypedDocumentNode } from '@apollo/client'
import { useApolloClient, useQuery } from '@apollo/client/react'
import { useEffect, useMemo } from 'react'

import { useAuth } from '@/auth/useAuth'
import { AuthUserDocument } from '@/graphql/api/generated'

import type {
  CommunauteResumee,
  Demande,
  StatutDemande,
} from './etatBienDemarrer'

type Reponse = {
  currentUser?: {
    id: string
    circleMemberships?: {
      edges?: Array<{
        node?: {
          id: string
          status: string
          createdAt?: string | null
          updatedAt?: string | null
          circle?: CommunauteResumee | null
        } | null
      } | null> | null
    } | null
  } | null
}

export const NOS_COMMUNS_MES_DEMANDES: TypedDocumentNode<
  Reponse,
  Record<string, never>
> = gql`
  query nosCommunsMesDemandes {
    currentUser {
      id
      circleMemberships(
        first: 50
        status_list: ["pending", "invited", "rejected"]
      ) {
        edges {
          node {
            id
            status
            createdAt
            updatedAt
            circle {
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
    }
  }
`

const STATUTS: ReadonlySet<string> = new Set(['pending', 'invited', 'rejected'])

export function demandesDepuisReponse(reponse: Reponse | undefined): Demande[] {
  return (reponse?.currentUser?.circleMemberships?.edges ?? []).flatMap(
    (arete) => {
      const node = arete?.node
      if (!node?.circle || !STATUTS.has(node.status)) {
        return []
      }
      return [
        {
          id: node.id,
          statut: node.status as StatutDemande,
          communaute: node.circle,
          date:
            node.status === 'pending'
              ? (node.createdAt ?? node.updatedAt)
              : (node.updatedAt ?? node.createdAt),
        },
      ]
    }
  )
}

/**
 * Demandes et invitations du compte ; `pret` passe à vrai une fois la réponse reçue.
 * `actif: false` évite la requête quand l'appelant n'en a pas besoin (membre déjà accueilli).
 */
export function useMesDemandes({ actif = true }: { actif?: boolean } = {}) {
  const auth = useAuth()
  const skip = !auth.user || !actif
  const { data, error } = useQuery(NOS_COMMUNS_MES_DEMANDES, {
    fetchPolicy: 'cache-and-network',
    skip,
  })
  const demandes = useMemo(
    () => (skip ? [] : demandesDepuisReponse(data)),
    [data, skip]
  )
  // En cas d'erreur, on avance sans demandes plutôt que de laisser l'accueil vide.
  return { demandes, pret: skip || Boolean(data) || Boolean(error) }
}

/**
 * Nos Communs (15 déc.) : le compte chargé par l'interface est gardé en mémoire (même après
 * un rechargement dans le même onglet). Quand un responsable accepte la demande depuis son
 * propre compte, rien ne prévenait ce navigateur : « Bien démarrer » restait sur « en
 * attente ». Tant que la personne n'est membre d'aucune communauté, on relit donc son
 * compte et ses demandes à l'affichage de la carte et à chaque retour sur l'onglet.
 */
export function useRafraichirAdhesion(actif: boolean) {
  const apolloClient = useApolloClient()
  useEffect(() => {
    if (!actif) return
    const rafraichir = () =>
      void apolloClient
        .refetchQueries({
          include: [AuthUserDocument, NOS_COMMUNS_MES_DEMANDES],
        })
        .catch(() => {
          // Sans réseau, la carte garde son dernier état.
        })
    rafraichir()
    const surRetour = () => {
      if (document.visibilityState === 'visible') rafraichir()
    }
    document.addEventListener('visibilitychange', surRetour)
    return () => document.removeEventListener('visibilitychange', surRetour)
  }, [actif, apolloClient])
}
