// =============================================================================
// Nos Communs : description des catégories (info-bulle « ? » du choix de
// catégorie, champ « Description » de l'administration).
//
// Le champ `description` a été ajouté à l'API par Nos Communs. Ces requêtes sont
// écrites à part (non typées) pour ne pas régénérer src/graphql/api/generated.ts,
// le fichier produit automatiquement à partir du schéma de Communo.
// =============================================================================

import { gql } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { useMemo } from 'react'

type DescriptionNode = { id: string; description?: string | null }

export const CATEGORY_DESCRIPTIONS_QUERY = gql`
  query NosCommunsCategoryDescriptions($first: Int = 500) {
    materialCategories(first: $first) {
      edges {
        node {
          id
          description
        }
      }
    }
  }
`

export const CATEGORY_DESCRIPTION_QUERY = gql`
  query NosCommunsCategoryDescription($id: ID!) {
    materialCategory(id: $id) {
      id
      description
    }
  }
`

export const UPDATE_CATEGORY_DESCRIPTION_MUTATION = gql`
  mutation NosCommunsUpdateCategoryDescription($id: ID!, $description: String) {
    updateMaterialCategory(input: { id: $id, description: $description }) {
      materialCategory {
        id
        description
      }
    }
  }
`

/** Descriptions de toutes les catégories, par identifiant (vides ignorées). */
export const useCategoryDescriptions = (): Map<string, string> => {
  const { data } = useQuery<{
    materialCategories?: {
      edges?: Array<{ node?: DescriptionNode | null } | null> | null
    } | null
  }>(CATEGORY_DESCRIPTIONS_QUERY)

  return useMemo(() => {
    const map = new Map<string, string>()
    for (const edge of data?.materialCategories?.edges ?? []) {
      const text = edge?.node?.description?.trim()
      if (edge?.node?.id && text) map.set(edge.node.id, text)
    }
    return map
  }, [data])
}
