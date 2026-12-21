// =============================================================================
// Nos Communs : liste des grandes catégories de l'administration.
//
// La requête d'origine (AdminCategoriesRoot) lisait une page de TOUTES les
// catégories puis gardait les grandes dans le navigateur : avec 20 par page,
// des grandes catégories manquaient et « Suivant » ne les montrait pas.
// Celle-ci demande à l'API les seules grandes catégories (filtre
// `exists: [{ parent: false }]`, ajouté à l'API par Nos Communs). Même forme de
// réponse que l'originale ; écrite à part pour ne pas régénérer generated.ts.
// =============================================================================

import type { TypedDocumentNode } from '@apollo/client'
import { gql } from '@apollo/client'

import type {
  AdminCategoriesRootQuery,
  AdminCategoriesRootQueryVariables,
} from '@/graphql/api/generated'

export const ADMIN_ROOT_CATEGORIES_QUERY: TypedDocumentNode<
  AdminCategoriesRootQuery,
  AdminCategoriesRootQueryVariables
> = gql`
  query NosCommunsAdminRootCategories(
    $first: Int
    $after: String
    $before: String
    $last: Int
  ) {
    materialCategories(
      first: $first
      after: $after
      before: $before
      last: $last
      exists: [{ parent: false }]
    ) {
      totalCount
      edges {
        cursor
        node {
          id
          slug
          name
          nameFr
          nameEn
          parent {
            id
          }
          materials {
            totalCount
          }
          image {
            id
            contentUrl
          }
        }
      }
      pageInfo {
        startCursor
        endCursor
        hasNextPage
        hasPreviousPage
      }
    }
  }
`
