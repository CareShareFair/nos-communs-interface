// =============================================================================
// Nos Communs : état de publication d'un objet (brouillon, publié, en pause),
// pour le libellé du bouton d'enregistrement du formulaire.
//
// Depuis la correction de l'API, enregistrer un objet « en pause » le laisse en
// pause : le bouton ne doit alors plus dire « Enregistrer et publier ».
// Requête écrite à part (non typée) pour ne pas régénérer
// src/graphql/api/generated.ts.
// =============================================================================

import { gql } from '@apollo/client'
import { useQuery } from '@apollo/client/react'

const MATERIAL_STATUS_QUERY = gql`
  query NosCommunsMaterialStatus($id: ID!) {
    material(id: $id) {
      id
      status
    }
  }
`

type MaterialStatusData = {
  material?: { id: string; status?: string | null } | null
}

/** Vrai quand l'objet est actuellement en pause. */
export const useMaterialIsPaused = (materialId?: string | null): boolean => {
  const { data } = useQuery<MaterialStatusData>(MATERIAL_STATUS_QUERY, {
    variables: { id: materialId ?? '' },
    skip: !materialId,
    fetchPolicy: 'cache-and-network',
  })
  return data?.material?.status === 'paused'
}
