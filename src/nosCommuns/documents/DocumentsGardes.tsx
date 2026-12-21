'use client'

/**
 * Nos Communs (16 décembre 2026, décision du propriétaire) : « Documents gardés ». Quand l'autre
 * personne d'un prêt supprime son compte (ou que l'objet est supprimé), le prêt disparaît
 * mais ses documents restent lisibles ici jusqu'à la fin de leur durée de conservation.
 * Rien ne s'affiche quand il n'y en a pas.
 */
import { gql, type TypedDocumentNode } from '@apollo/client'
import { useQuery } from '@apollo/client/react'
import { Card, HStack, Link, Stack, Text } from '@chakra-ui/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

type Lien = { id: string; contentUrl?: string | null } | null

type DocumentGarde = {
  id: string
  kind: 'pret' | 'don' | 'vente'
  materialName: string
  bookingStart?: string | null
  bookingEnd?: string | null
  keptUntil: string
  contractDocument?: Lien
  recapDocument?: Lien
  proofDocument?: Lien
  signedDocument?: Lien
}

export const DOCUMENTS_GARDES: TypedDocumentNode<
  { keptBookingDocuments?: DocumentGarde[] | null },
  Record<string, never>
> = gql`
  query nosCommunsDocumentsGardes {
    keptBookingDocuments {
      id
      kind
      materialName
      bookingStart
      bookingEnd
      keptUntil
      contractDocument {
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
      signedDocument {
        id
        contentUrl
      }
    }
  }
`

export const DocumentsGardes = () => {
  const { t, i18n } = useTranslation()
  const { data } = useQuery(DOCUMENTS_GARDES, {
    fetchPolicy: 'cache-and-network',
  })
  const lignes = data?.keptBookingDocuments ?? []
  if (lignes.length === 0) return null

  const date = (iso?: string | null) =>
    iso ? new Date(iso).toLocaleDateString(i18n.language) : '…'

  return (
    <Card.Root mb="20" rounded="2xl" borderWidth="1px">
      <Card.Body gap={4}>
        <Text fontWeight="semibold" fontSize="lg">
          {t('nosCommuns.documents.gardes.titre')}
        </Text>
        <Text textStyle="sm" color="fg.muted">
          {t('nosCommuns.documents.gardes.intro')}
        </Text>
        <Stack gap={4}>
          {lignes.map((ligne) => {
            const liens = [
              {
                cle: 'contrat',
                doc: ligne.signedDocument ?? ligne.contractDocument,
              },
              { cle: 'recap', doc: ligne.recapDocument },
              { cle: 'justificatif', doc: ligne.proofDocument },
            ].filter((l) => l.doc?.contentUrl)
            return (
              <Stack key={ligne.id} gap={1} borderTopWidth="1px" pt={3}>
                <Text fontWeight="medium" wordBreak="break-word">
                  {t(`nosCommuns.documents.gardes.type.${ligne.kind}`)} :{' '}
                  {ligne.materialName}
                </Text>
                <Text textStyle="sm" color="fg.muted">
                  {t('nosCommuns.documents.gardes.periode', {
                    debut: date(ligne.bookingStart),
                    fin: date(ligne.bookingEnd),
                    jusquau: date(ligne.keptUntil),
                  })}
                </Text>
                <HStack gap={4} wrap="wrap">
                  {liens.map((l) => (
                    <Link
                      key={l.cle}
                      href={l.doc?.contentUrl ?? undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      colorPalette="brand"
                      textDecoration="underline"
                    >
                      {t(`nosCommuns.documents.gardes.lien.${l.cle}`)}
                    </Link>
                  ))}
                </HStack>
              </Stack>
            )
          })}
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
