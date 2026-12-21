/**
 * Nos Communs (15 décembre 2026) : requête et actions des documents d'un prêt, écrites à la
 * main (le schéma généré n'est pas régénéré depuis ce poste).
 */
import { gql, type TypedDocumentNode } from '@apollo/client'

type DocumentLien = { id: string; contentUrl?: string | null } | null

export type DocumentsPretReponse = {
  materialBooking?: {
    id: string
    nosCommunsDocuments?: string | null
    contract?: {
      id: string
      pdfDocument?: DocumentLien
      recapDocument?: DocumentLien
      proofDocument?: DocumentLien
    } | null
  } | null
}

export const NOS_COMMUNS_DOCUMENTS_PRET: TypedDocumentNode<
  DocumentsPretReponse,
  { id: string }
> = gql`
  query nosCommunsDocumentsPret($id: ID!) {
    materialBooking(id: $id) {
      id
      nosCommunsDocuments
      contract {
        id
        pdfDocument {
          id
          contentUrl
        }
        recapDocument {
          id
          contentUrl
        }
        proofDocument {
          id
          contentUrl
        }
      }
    }
  }
`

type ReponseMutation<Nom extends string> = {
  [K in Nom]?: {
    materialBooking?: { id: string; nosCommunsDocuments?: string | null } | null
  } | null
}

export const NOS_COMMUNS_CREER_DOCUMENT: TypedDocumentNode<
  ReponseMutation<'createBookingDocumentMaterialBooking'>,
  { id: string; kind: 'contract' | 'recap' }
> = gql`
  mutation nosCommunsCreerDocument($id: ID!, $kind: String!) {
    createBookingDocumentMaterialBooking(input: { id: $id, kind: $kind }) {
      materialBooking {
        id
        nosCommunsDocuments
      }
    }
  }
`

export const NOS_COMMUNS_ENVOYER_CODE: TypedDocumentNode<
  ReponseMutation<'sendBookingSignatureCodeMaterialBooking'>,
  { id: string }
> = gql`
  mutation nosCommunsEnvoyerCode($id: ID!) {
    sendBookingSignatureCodeMaterialBooking(input: { id: $id }) {
      materialBooking {
        id
      }
    }
  }
`

export const NOS_COMMUNS_SIGNER: TypedDocumentNode<
  ReponseMutation<'signBookingContractMaterialBooking'>,
  { id: string; code?: string | null }
> = gql`
  mutation nosCommunsSigner($id: ID!, $code: String) {
    signBookingContractMaterialBooking(input: { id: $id, code: $code }) {
      materialBooking {
        id
        nosCommunsDocuments
      }
    }
  }
`
