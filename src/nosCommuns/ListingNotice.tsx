/*
 * Nos Communs (13 décembre 2026), chantier 6 du lot 1 : encart d'un objet donné ou vendu sur sa
 * fiche. Au voisin : comment l'obtenir (« Je suis intéressé·e », puis la messagerie). Au
 * propriétaire : « Marquer comme donné / vendu », qui retire l'annonce (pause).
 */
import { Box, HStack, Text } from '@chakra-ui/react'
import { useMutation } from '@apollo/client/react'
import React from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { toaster } from '@/components/ui/toaster'
import { MarkMaterialHandedOverDocument } from '@/graphql/api/generated'

import { ListingBadge } from './ListingBadge'
import { asListingType } from './listingType'

export const ListingNotice = ({
  material,
  isOwner,
  testIdSuffix = '',
}: {
  material: {
    id: string
    listingType?: string | null
    indicativePriceInCents?: number | null
    handedOverAt?: string | null
  }
  isOwner: boolean
  /** La fiche affiche l'encart deux fois (ordinateur, téléphone) : identifiants distincts. */
  testIdSuffix?: string
}) => {
  const { t, i18n } = useTranslation()
  const type = asListingType(material.listingType)
  const [markHandedOver, { loading }] = useMutation(
    MarkMaterialHandedOverDocument
  )
  if (type === 'share') return null

  const handedOverOn = material.handedOverAt
    ? new Date(material.handedOverAt).toLocaleDateString(i18n.language)
    : null

  const mark = async (handedOver: boolean) => {
    try {
      await markHandedOver({
        variables: { id: material.id, handedOver },
      })
      toaster.create({
        type: 'success',
        title: t(
          handedOver
            ? `pooling.listingType.marked.${type}`
            : 'pooling.listingType.unmarked'
        ),
      })
    } catch (error) {
      // Nos Communs (15 décembre 2026) : un contrat obligatoire doit être signé avant.
      const contratNonSigne = String(
        (error as { message?: string } | null)?.message ?? ''
      ).includes('BOOKING_CONTRACT_NOT_SIGNED')
      toaster.create({
        type: 'error',
        title: t(
          contratNonSigne
            ? 'pooling.listingType.contractNotSigned'
            : 'pooling.listingType.error'
        ),
      })
    }
  }

  return (
    <Box
      w="100%"
      borderWidth="1px"
      borderColor="border.muted"
      borderRadius="xl"
      p={4}
      data-testid={`material-listing-notice${testIdSuffix}`}
    >
      <HStack mb={2}>
        <ListingBadge
          listingType={type}
          indicativePriceInCents={material.indicativePriceInCents}
        />
      </HStack>
      {handedOverOn ? (
        <Text fontSize="sm">
          {t(`pooling.listingType.handedOverOn.${type}`, {
            date: handedOverOn,
          })}
        </Text>
      ) : (
        <Text fontSize="sm" color="fg.muted">
          {t(
            isOwner
              ? `pooling.listingType.notice.owner.${type}`
              : `pooling.listingType.notice.neighbour.${type}`
          )}
        </Text>
      )}
      {isOwner && (
        <Button
          mt={3}
          size="sm"
          variant={handedOverOn ? 'outline' : 'solid'}
          colorPalette="brand"
          loading={loading}
          onClick={() => mark(!handedOverOn)}
          data-testid={`material-mark-handed-over${testIdSuffix}`}
        >
          {handedOverOn
            ? t('pooling.listingType.unmark')
            : t(`pooling.listingType.mark.${type}`)}
        </Button>
      )}
    </Box>
  )
}
